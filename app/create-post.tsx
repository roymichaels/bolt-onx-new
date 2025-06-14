import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TextInput, 
  TouchableOpacity, 
  Alert,
  Platform,
  ActionSheetIOS,
  Switch
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, Camera, X, MapPin, Package, DollarSign } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { generateId } from '@/utils/helpers';
import { uploadImageToPinata, validateFileForPinata } from '@/services/pinata';

export default function CreatePostScreen() {
  const { currentUser } = useGlobalState();
  const [postType, setPostType] = useState<'post' | 'product'>('post');
  const [content, setContent] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [deliveryOptions, setDeliveryOptions] = useState<string[]>(['Cash on Delivery']);
  const [isAvailable, setIsAvailable] = useState(true);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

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

  const requestPermissions = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant permission to access your photo library');
        return false;
      }
    }
    return true;
  };

  const showImagePickerOptions = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Take Photo', 'Choose from Library'],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) {
            openCamera();
          } else if (buttonIndex === 2) {
            openImagePicker();
          }
        }
      );
    } else if (Platform.OS === 'android') {
      Alert.alert(
        'Add Image',
        'Choose an option',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Take Photo', onPress: openCamera },
          { text: 'Choose from Library', onPress: openImagePicker },
        ]
      );
    } else {
      // Web - create file input
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e: any) => {
        const file = e.target.files[0];
        if (file) {
          uploadWebImage(file);
        }
      };
      input.click();
    }
  };

  const openCamera = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadMobileImage(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open camera');
    }
  };

  const openImagePicker = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
        allowsMultipleSelection: true,
        selectionLimit: 5,
      });

      if (!result.canceled && result.assets.length > 0) {
        for (const asset of result.assets) {
          await uploadMobileImage(asset);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open image picker');
    }
  };

  const uploadWebImage = async (file: File) => {
    try {
      setUploadingImage(true);
      await validateFileForPinata(file);
      const imageUrl = await uploadImageToPinata(file);
      
      if (imageUrl) {
        setImages(prev => [...prev, imageUrl]);
      } else {
        Alert.alert('Error', 'Failed to upload image');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  const uploadMobileImage = async (asset: ImagePicker.ImagePickerAsset) => {
    try {
      setUploadingImage(true);

      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        type: 'image/jpeg',
        name: 'image.jpg',
      } as any);

      const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiI1NTQ3MTEzOS1hOWUzLTQxZTgtYTVlZS0xMmFlZDdjODYzMWIiLCJlbWFpbCI6InJveW1pY2hhZWxzZG90Y29tQHBtLm1lIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsInBpbl9wb2xpY3kiOnsicmVnaW9ucyI6W3siZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiRlJBMSJ9LHsiZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiTllDMSJ9XSwidmVyc2lvbiI6MX0sIm1mYV9lbmFibGVkIjpmYWxzZSwic3RhdHVzIjoiQUNUSVZFIn0sImF1dGhlbnRpY2F0aW9uVHlwZSI6InNjb3BlZEtleSIsInNjb3BlZEtleUtleSI6IjdhZWY0ZDlkYjc0ZTY4YjJkYWE5Iiwic2NvcGVkS2V5U2VjcmV0IjoiZTE1YjgwNGQ1OTRlZmYyOTFkZjYxYjkzYWNkYzRhNjBiN2VlODMxODgzNTM5MjNmZTc3MWZkMTc0YThkNTAxNyIsImV4cCI6MTc3ODQ0MzI2NH0.vORfX1_OuoMyweixAVwEGdd969ji3vYzIzw1VtDsxU8`,
        },
        body: formData,
      });

      const result = await response.json();
      if (result.IpfsHash) {
        const imageUrl = `https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`;
        setImages(prev => [...prev, imageUrl]);
      } else {
        Alert.alert('Error', 'Failed to upload image');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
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
      Alert.alert('Error', 'You must be logged in to create a post');
      return;
    }

    if (!content.trim()) {
      Alert.alert('Error', 'Please enter some content');
      return;
    }

    if (postType === 'product') {
      if (!canCreateProduct()) {
        Alert.alert('Error', 'Only vendor business users can create products');
        return;
      }

      if (!price || parseFloat(price) <= 0) {
        Alert.alert('Error', 'Please enter a valid price');
        return;
      }

      if (!category.trim()) {
        Alert.alert('Error', 'Please enter a category');
        return;
      }

      if (deliveryOptions.length === 0) {
        Alert.alert('Error', 'Please select at least one delivery option');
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
        'Success', 
        `${postType === 'product' ? 'Product' : 'Post'} created successfully!`,
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to create post. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color={COLORS.neutral[600]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create {postType === 'product' ? 'Product' : 'Post'}</Text>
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
              Post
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
                Product
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Content */}
        <View style={styles.section}>
          <Text style={styles.label}>Content *</Text>
          <TextInput
            style={styles.textArea}
            value={content}
            onChangeText={setContent}
            placeholder={`What would you like to ${postType === 'product' ? 'sell' : 'share'}?`}
            placeholderTextColor={COLORS.neutral[400]}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />
        </View>

        {/* Images */}
        <View style={styles.section}>
          <Text style={styles.label}>Images</Text>
          <View style={styles.imagesContainer}>
            {images.map((image, index) => (
              <View key={index} style={styles.imageItem}>
                <View style={styles.imagePlaceholder}>
                  <Text style={styles.imageText}>📷 {index + 1}</Text>
                </View>
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => removeImage(index)}
                  activeOpacity={0.7}
                >
                  <X size={16} color={COLORS.white} />
                </TouchableOpacity>
              </View>
            ))}
            {images.length < 5 && (
              <TouchableOpacity
                style={styles.addImageButton}
                onPress={showImagePickerOptions}
                disabled={uploadingImage}
                activeOpacity={0.7}
              >
                <Camera size={24} color={COLORS.neutral[500]} />
                <Text style={styles.addImageText}>
                  {uploadingImage ? 'Uploading...' : 'Add Image'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Product-specific fields */}
        {postType === 'product' && (
          <>
            {/* Price */}
            <View style={styles.section}>
              <Text style={styles.label}>Price *</Text>
              <View style={styles.priceContainer}>
                <DollarSign size={20} color={COLORS.neutral[500]} />
                <TextInput
                  style={styles.priceInput}
                  value={price}
                  onChangeText={setPrice}
                  placeholder="0.00"
                  placeholderTextColor={COLORS.neutral[400]}
                  keyboardType="decimal-pad"
                />
                <Text style={styles.currency}>{currency}</Text>
              </View>
            </View>

            {/* Category */}
            <View style={styles.section}>
              <Text style={styles.label}>Category *</Text>
              <TextInput
                style={styles.input}
                value={category}
                onChangeText={setCategory}
                placeholder="e.g., Electronics, Clothing, Food"
                placeholderTextColor={COLORS.neutral[400]}
              />
            </View>

            {/* Location */}
            <View style={styles.section}>
              <Text style={styles.label}>Location</Text>
              <View style={styles.locationContainer}>
                <MapPin size={20} color={COLORS.neutral[500]} />
                <TextInput
                  style={styles.locationInput}
                  value={location}
                  onChangeText={setLocation}
                  placeholder="Where is this item located?"
                  placeholderTextColor={COLORS.neutral[400]}
                />
              </View>
            </View>

            {/* Delivery Options */}
            <View style={styles.section}>
              <Text style={styles.label}>Delivery Options *</Text>
              <View style={styles.deliveryOptions}>
                {['Cash on Delivery', 'Pickup Only', 'Bank Transfer', 'Mobile Money'].map((option) => (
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
              <View style={styles.availabilityContainer}>
                <Text style={styles.label}>Available for Sale</Text>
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
          title="Cancel"
          onPress={() => router.back()}
          variant="outline"
          style={styles.cancelButton}
        />
        <Button
          title={`Create ${postType === 'product' ? 'Product' : 'Post'}`}
          onPress={handleSubmit}
          loading={loading}
          style={styles.submitButton}
        />
      </View>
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
  imagesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  imageItem: {
    position: 'relative',
    marginRight: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  imagePlaceholder: {
    width: 80,
    height: 80,
    backgroundColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.neutral[500],
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: COLORS.error,
    borderRadius: BORDER_RADIUS.full,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageButton: {
    width: 80,
    height: 80,
    borderWidth: 2,
    borderColor: COLORS.neutral[300],
    borderStyle: 'dashed',
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginTop: SPACING.xs,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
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