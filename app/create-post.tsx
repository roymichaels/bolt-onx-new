import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TextInput, 
  TouchableOpacity, 
  Alert,
  Switch,
  I18nManager
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, MapPin, Package, DollarSign, Plus } from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import Button from '@/components/ui/Button';
import ImageUploadModal from '@/components/ui/ImageUploadModal';
import ImageCarousel from '@/components/ui/ImageCarousel';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { generateId } from '@/utils/helpers';
import i18n, { isRTL } from '@/utils/i18n';

export default function CreatePostScreen() {
  const { currentUser } = useGlobalState();
  const [postType, setPostType] = useState<'post' | 'product'>('post');
  const [content, setContent] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [deliveryOptions, setDeliveryOptions] = useState<string[]>([i18n.t('cashOnDelivery')]);
  const [isAvailable, setIsAvailable] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);

  // Set RTL layout if needed
  useEffect(() => {
    I18nManager.forceRTL(isRTL());
  }, []);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
  };

  const canCreateProduct = (): boolean => {
    if (!currentUser) return false;
    const role = currentUser.role?.toLowerCase() || 'user';
    return ['vendor', 'business', 'admin', 'superadmin'].some(allowedRole => 
      role.includes(allowedRole)
    );
  };

  const handleImagesSelected = (newImages: string[]) => {
    setImages(prev => [...prev, ...newImages]);
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const toggleDeliveryOption = (option: string) => {
    setDeliveryOptions(prev => {
      if (prev.includes(option)) {
        return prev.filter(o => o !== option);
      } else {
        return [...prev, option];
      }
    });
  };

  const handleSubmit = async () => {
    if (!currentUser) {
      Alert.alert(i18n.t('error'), 'You must be logged in to create a post');
      return;
    }

    if (!content.trim()) {
      Alert.alert(i18n.t('error'), i18n.t('contentRequired'));
      return;
    }

    if (postType === 'product') {
      if (!canCreateProduct()) {
        Alert.alert(i18n.t('error'), 'Only vendor business users can create products');
        return;
      }

      if (!price || parseFloat(price) <= 0) {
        Alert.alert(i18n.t('error'), i18n.t('priceRequired'));
        return;
      }

      if (!category.trim()) {
        Alert.alert(i18n.t('error'), i18n.t('categoryRequired'));
        return;
      }

      if (deliveryOptions.length === 0) {
        Alert.alert(i18n.t('error'), 'Please select at least one delivery option');
        return;
      }
    }

    setLoading(true);

    try {
      const postId = generateId();
      const postData = {
        id: postId,
        userId: currentUser.id,
        userFullName: currentUser.fullName,
        userAvatar: currentUser.avatar,
        userRole: currentUser.role || 'user',
        type: postType,
        content: content.trim(),
        images,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        likesCount: 0,
        commentsCount: 0,
        viewsCount: 0,
        ...(postType === 'product' && {
          price: parseFloat(price),
          currency,
          category: category.trim(),
          location: location.trim(),
          isAvailable,
          deliveryOptions,
        }),
      };

      gun.get('onx_posts').get(postId).put(postData);

      Alert.alert(
        i18n.t('success'), 
        `${postType === 'product' ? i18n.t('product') : i18n.t('post')} created successfully!`,
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      Alert.alert(i18n.t('error'), 'Failed to create post. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const deliveryOptionsData = [
    i18n.t('cashOnDelivery'),
    i18n.t('pickupOnly'),
    i18n.t('bankTransfer'),
    i18n.t('mobileMoneyTransfer'),
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.header, isRTL() && styles.rtlHeader]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color={COLORS.neutral[600]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {i18n.t(postType === 'product' ? 'createProduct' : 'createPost')}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Post Type Selector */}
        <View style={styles.typeSelector}>
          <TouchableOpacity
            style={[styles.typeOption, postType === 'post' && styles.activeTypeOption]}
            onPress={() => setPostType('post')}
            activeOpacity={0.7}
          >
            <Text style={[styles.typeText, postType === 'post' && styles.activeTypeText]}>
              {i18n.t('post')}
            </Text>
          </TouchableOpacity>
          {canCreateProduct() && (
            <TouchableOpacity
              style={[styles.typeOption, postType === 'product' && styles.activeTypeOption]}
              onPress={() => setPostType('product')}
              activeOpacity={0.7}
            >
              <Package size={16} color={postType === 'product' ? COLORS.white : COLORS.neutral[600]} />
              <Text style={[styles.typeText, postType === 'product' && styles.activeTypeText]}>
                {i18n.t('product')}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Content */}
        <View style={styles.section}>
          <Text style={[styles.label, isRTL() && styles.rtlText]}>
            {i18n.t('content')} *
          </Text>
          <TextInput
            style={[styles.textArea, isRTL() && styles.rtlTextInput]}
            value={content}
            onChangeText={setContent}
            placeholder={`What would you like to ${postType === 'product' ? 'sell' : 'share'}?`}
            placeholderTextColor={COLORS.neutral[400]}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
            textAlign={isRTL() ? 'right' : 'left'}
          />
        </View>

        {/* Images */}
        <View style={styles.section}>
          <Text style={[styles.label, isRTL() && styles.rtlText]}>
            {i18n.t('addImage')}
          </Text>
          
          {images.length > 0 && (
            <View style={styles.imagesPreview}>
              <ImageCarousel
                images={images}
                style={styles.carousel}
                showIndicators={true}
                onImagePress={(index) => {
                  Alert.alert(
                    'Remove Image',
                    'Do you want to remove this image?',
                    [
                      { text: i18n.t('cancel'), style: 'cancel' },
                      { text: 'Remove', onPress: () => removeImage(index), style: 'destructive' },
                    ]
                  );
                }}
              />
            </View>
          )}

          {images.length < 5 && (
            <TouchableOpacity
              style={styles.addImageButton}
              onPress={() => setShowImageModal(true)}
              activeOpacity={0.7}
            >
              <Plus size={24} color={COLORS.primary[500]} />
              <Text style={styles.addImageText}>
                {i18n.t('addImage')} ({images.length}/5)
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Product-specific fields */}
        {postType === 'product' && (
          <>
            {/* Price */}
            <View style={styles.section}>
              <Text style={[styles.label, isRTL() && styles.rtlText]}>
                {i18n.t('price')} *
              </Text>
              <View style={[styles.priceContainer, isRTL() && styles.rtlPriceContainer]}>
                <DollarSign size={20} color={COLORS.neutral[500]} />
                <TextInput
                  style={[styles.priceInput, isRTL() && styles.rtlTextInput]}
                  value={price}
                  onChangeText={setPrice}
                  placeholder="0.00"
                  placeholderTextColor={COLORS.neutral[400]}
                  keyboardType="decimal-pad"
                  textAlign={isRTL() ? 'right' : 'left'}
                />
                <Text style={styles.currency}>{currency}</Text>
              </View>
            </View>

            {/* Category */}
            <View style={styles.section}>
              <Text style={[styles.label, isRTL() && styles.rtlText]}>
                {i18n.t('category')} *
              </Text>
              <TextInput
                style={[styles.input, isRTL() && styles.rtlTextInput]}
                value={category}
                onChangeText={setCategory}
                placeholder="e.g., Electronics, Clothing, Food"
                placeholderTextColor={COLORS.neutral[400]}
                textAlign={isRTL() ? 'right' : 'left'}
              />
            </View>

            {/* Location */}
            <View style={styles.section}>
              <Text style={[styles.label, isRTL() && styles.rtlText]}>
                {i18n.t('location')}
              </Text>
              <View style={[styles.locationContainer, isRTL() && styles.rtlLocationContainer]}>
                <MapPin size={20} color={COLORS.neutral[500]} />
                <TextInput
                  style={[styles.locationInput, isRTL() && styles.rtlTextInput]}
                  value={location}
                  onChangeText={setLocation}
                  placeholder="Where is this item located?"
                  placeholderTextColor={COLORS.neutral[400]}
                  textAlign={isRTL() ? 'right' : 'left'}
                />
              </View>
            </View>

            {/* Delivery Options */}
            <View style={styles.section}>
              <Text style={[styles.label, isRTL() && styles.rtlText]}>
                {i18n.t('deliveryOptions')} *
              </Text>
              <View style={styles.deliveryOptions}>
                {deliveryOptionsData.map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.deliveryOption,
                      deliveryOptions.includes(option) && styles.selectedDeliveryOption
                    ]}
                    onPress={() => toggleDeliveryOption(option)}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.deliveryOptionText,
                      deliveryOptions.includes(option) && styles.selectedDeliveryOptionText
                    ]}>
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Availability */}
            <View style={styles.section}>
              <View style={[styles.availabilityContainer, isRTL() && styles.rtlAvailabilityContainer]}>
                <Text style={[styles.label, isRTL() && styles.rtlText]}>
                  {i18n.t('available')}
                </Text>
                <Switch
                  value={isAvailable}
                  onValueChange={setIsAvailable}
                  trackColor={{ false: COLORS.neutral[300], true: COLORS.primary[500] }}
                  thumbColor={COLORS.white}
                />
              </View>
            </View>
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={i18n.t('cancel')}
          onPress={() => router.back()}
          variant="outline"
          style={styles.cancelButton}
        />
        <Button
          title={i18n.t(postType === 'product' ? 'createProduct' : 'createPost')}
          onPress={handleSubmit}
          loading={loading}
          style={styles.submitButton}
        />
      </View>

      <ImageUploadModal
        visible={showImageModal}
        onClose={() => setShowImageModal(false)}
        onImagesSelected={handleImagesSelected}
        maxImages={5 - images.length}
        aspectRatio={[16, 9]}
        allowMultiple={true}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  rtlHeader: {
    flexDirection: 'row-reverse',
  },
  backButton: {
    padding: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  typeSelector: {
    flexDirection: 'row',
    marginVertical: SPACING.lg,
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xs,
  },
  typeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
  },
  activeTypeOption: {
    backgroundColor: COLORS.primary[500],
  },
  typeText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginLeft: SPACING.xs,
  },
  activeTypeText: {
    color: COLORS.white,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
    marginBottom: SPACING.sm,
  },
  rtlText: {
    textAlign: 'right',
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
  },
  rtlTextInput: {
    textAlign: 'right',
  },
  textArea: {
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
    height: 120,
    textAlignVertical: 'top',
  },
  imagesPreview: {
    marginBottom: SPACING.md,
  },
  carousel: {
    marginBottom: SPACING.sm,
  },
  addImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
    borderWidth: 2,
    borderColor: COLORS.primary[500],
    borderStyle: 'dashed',
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary[50],
  },
  addImageText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
    marginLeft: SPACING.sm,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
  },
  rtlPriceContainer: {
    flexDirection: 'row-reverse',
  },
  priceInput: {
    flex: 1,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
    marginLeft: SPACING.sm,
  },
  currency: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
  },
  rtlLocationContainer: {
    flexDirection: 'row-reverse',
  },
  locationInput: {
    flex: 1,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
    marginLeft: SPACING.sm,
  },
  deliveryOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  deliveryOption: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  selectedDeliveryOption: {
    backgroundColor: COLORS.primary[500],
    borderColor: COLORS.primary[500],
  },
  deliveryOptionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  selectedDeliveryOptionText: {
    color: COLORS.white,
  },
  availabilityContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rtlAvailabilityContainer: {
    flexDirection: 'row-reverse',
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
    gap: SPACING.sm,
  },
  cancelButton: {
    flex: 1,
  },
  submitButton: {
    flex: 1,
  },
});