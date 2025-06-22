import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import {
  X,
  Store,
  MapPin,
  Globe,
  Phone,
  Cannabis,
  Pill,
} from 'lucide-react-native';
import Button from '@/components/ui/Button';
import { Business } from '@/types/business';
import {
  COLORS,
  SPACING,
  FONT_SIZES,
  BORDER_RADIUS,
  SHADOWS,
} from '@/utils/constants';
import i18n from '@/i18n';

interface CreateBusinessModalProps {
  visible: boolean;
  onClose: () => void;
  onCreateBusiness: (businessData: Partial<Business>) => Promise<void>;
}

const BUSINESS_CATEGORIES = [
  'Cannabis',
  'Psychedelics',
  'Mushrooms',
  'Accessories',
  'Wellness',
  'Education',
  'Community',
  'Other',
];

const BUSINESS_TYPES = [
  { value: 'retail', label: 'Retail Store' },
  { value: 'service', label: 'Service Provider' },
  { value: 'producer', label: 'Producer/Grower' },
  { value: 'delivery', label: 'Delivery Service' },
  { value: 'education', label: 'Education/Training' },
  { value: 'wellness', label: 'Wellness Center' },
  { value: 'other', label: 'Other' },
];

export default function CreateBusinessModal({
  visible,
  onClose,
  onCreateBusiness,
}: CreateBusinessModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    category: '',
    businessType: 'other' as Business['businessType'],
    website: '',
    phone: '',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: '',
    },
    primaryColor: '',
    secondaryColor: '',
    themeColor: '',
    tags: '',
    acceptsOrders: false,
    hasDelivery: false,
  });
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field: string, value: any) => {
    if (field.startsWith('address.')) {
      const addressField = field.split('.')[1];
      setFormData((prev) => ({
        ...prev,
        address: {
          ...prev.address,
          [addressField]: value,
        },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [field]: value }));
    }
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      Alert.alert(
        i18n.t('general.error'),
        i18n.t('createBusinessModal.nameRequired')
      );
      return false;
    }
    if (!formData.slug.trim()) {
      Alert.alert(
        i18n.t('general.error'),
        i18n.t('createBusinessModal.usernameRequired')
      );
      return false;
    }
    if (!formData.description.trim()) {
      Alert.alert(
        i18n.t('general.error'),
        i18n.t('createBusinessModal.descriptionRequired')
      );
      return false;
    }
    if (!formData.category) {
      Alert.alert(
        i18n.t('general.error'),
        i18n.t('createBusinessModal.categoryRequired')
      );
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const businessData: Partial<Business> = {
        name: formData.name.trim(),
        slug: formData.slug.trim().toLowerCase(),
        description: formData.description.trim(),
        category: formData.category,
        businessType: formData.businessType,
        website: formData.website.trim() || undefined,
        phone: formData.phone.trim() || undefined,
        address: formData.address.street.trim() ? formData.address : undefined,
        tags: formData.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
        primaryColor: formData.primaryColor.trim() || undefined,
        secondaryColor: formData.secondaryColor.trim() || undefined,
        themeColor: formData.themeColor.trim() || undefined,
        acceptsOrders: formData.acceptsOrders,
        hasDelivery: formData.hasDelivery,
      };

      await onCreateBusiness(businessData);
      handleClose();
    } catch (error: any) {
      Alert.alert(
        i18n.t('general.error'),
        error.message || i18n.t('createBusinessModal.createFailed')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      name: '',
      slug: '',
      description: '',
      category: '',
      businessType: 'other',
      website: '',
      phone: '',
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: '',
        country: '',
      },
      primaryColor: '',
      secondaryColor: '',
      themeColor: '',
      tags: '',
      acceptsOrders: false,
      hasDelivery: false,
    });
    onClose();
  };

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'cannabis':
        return <Cannabis size={16} color={COLORS.primary[500]} />;
      case 'psychedelics':
      case 'mushrooms':
        return <Pill size={16} color={COLORS.primary[500]} />;
      default:
        return <Store size={16} color={COLORS.primary[500]} />;
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <X size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {i18n.t('createBusinessModal.title')}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Basic Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {i18n.t('createBusinessModal.basicInfo')}
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Business Name *</Text>
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(value) => handleInputChange('name', value)}
                placeholder="Enter your business name"
                placeholderTextColor={COLORS.neutral[400]}
                maxLength={100}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Business Username *</Text>
              <TextInput
                style={styles.input}
                value={formData.slug}
                onChangeText={(value) => handleInputChange('slug', value)}
                placeholder="my-business"
                placeholderTextColor={COLORS.neutral[400]}
                autoCapitalize="none"
                maxLength={30}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.description}
                onChangeText={(value) =>
                  handleInputChange('description', value)
                }
                placeholder="Describe your business profile..."
                placeholderTextColor={COLORS.neutral[400]}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                maxLength={500}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Category *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.categoryContainer}>
                  {BUSINESS_CATEGORIES.map((category) => (
                    <TouchableOpacity
                      key={category}
                      style={[
                        styles.categoryChip,
                        formData.category === category &&
                          styles.categoryChipSelected,
                      ]}
                      onPress={() => handleInputChange('category', category)}
                    >
                      {getCategoryIcon(category)}
                      <Text
                        style={[
                          styles.categoryChipText,
                          formData.category === category &&
                            styles.categoryChipTextSelected,
                        ]}
                      >
                        {category}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Business Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.categoryContainer}>
                  {BUSINESS_TYPES.map((type) => (
                    <TouchableOpacity
                      key={type.value}
                      style={[
                        styles.categoryChip,
                        formData.businessType === type.value &&
                          styles.categoryChipSelected,
                      ]}
                      onPress={() =>
                        handleInputChange('businessType', type.value)
                      }
                    >
                      <Text
                        style={[
                          styles.categoryChipText,
                          formData.businessType === type.value &&
                            styles.categoryChipTextSelected,
                        ]}
                      >
                        {type.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Tags</Text>
              <TextInput
                style={styles.input}
                value={formData.tags}
                onChangeText={(value) => handleInputChange('tags', value)}
                placeholder="e.g., organic, local, premium (comma separated)"
                placeholderTextColor={COLORS.neutral[400]}
                maxLength={200}
              />
            </View>

            <Text style={styles.sectionTitle}>
              {i18n.t('createBusinessModal.branding')}
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Primary Color</Text>
              <TextInput
                style={styles.input}
                value={formData.primaryColor}
                onChangeText={(value) =>
                  handleInputChange('primaryColor', value)
                }
                placeholder="#B99C5A"
                placeholderTextColor={COLORS.neutral[400]}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Theme Color</Text>
              <TextInput
                style={styles.input}
                value={formData.themeColor}
                onChangeText={(value) => handleInputChange('themeColor', value)}
                placeholder="#FF0000"
                placeholderTextColor={COLORS.neutral[400]}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Secondary Color</Text>
              <TextInput
                style={styles.input}
                value={formData.secondaryColor}
                onChangeText={(value) =>
                  handleInputChange('secondaryColor', value)
                }
                placeholder="#657786"
                placeholderTextColor={COLORS.neutral[400]}
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Contact Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {i18n.t('createBusinessModal.contactInfo')}
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Website</Text>
              <View style={styles.inputWithIcon}>
                <Globe size={20} color={COLORS.neutral[400]} />
                <TextInput
                  style={styles.inputWithIconText}
                  value={formData.website}
                  onChangeText={(value) => handleInputChange('website', value)}
                  placeholder="https://your-website.com"
                  placeholderTextColor={COLORS.neutral[400]}
                  autoCapitalize="none"
                  keyboardType="url"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Phone</Text>
              <View style={styles.inputWithIcon}>
                <Phone size={20} color={COLORS.neutral[400]} />
                <TextInput
                  style={styles.inputWithIconText}
                  value={formData.phone}
                  onChangeText={(value) => handleInputChange('phone', value)}
                  placeholder="+1 (555) 123-4567"
                  placeholderTextColor={COLORS.neutral[400]}
                  keyboardType="phone-pad"
                />
              </View>
            </View>
          </View>

          {/* Address */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {i18n.t('createBusinessModal.address')}
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Street Address</Text>
              <View style={styles.inputWithIcon}>
                <MapPin size={20} color={COLORS.neutral[400]} />
                <TextInput
                  style={styles.inputWithIconText}
                  value={formData.address.street}
                  onChangeText={(value) =>
                    handleInputChange('address.street', value)
                  }
                  placeholder="123 Main Street"
                  placeholderTextColor={COLORS.neutral[400]}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>City</Text>
                <TextInput
                  style={styles.input}
                  value={formData.address.city}
                  onChangeText={(value) =>
                    handleInputChange('address.city', value)
                  }
                  placeholder="City"
                  placeholderTextColor={COLORS.neutral[400]}
                />
              </View>

              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>State</Text>
                <TextInput
                  style={styles.input}
                  value={formData.address.state}
                  onChangeText={(value) =>
                    handleInputChange('address.state', value)
                  }
                  placeholder="State"
                  placeholderTextColor={COLORS.neutral[400]}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>ZIP Code</Text>
                <TextInput
                  style={styles.input}
                  value={formData.address.zipCode}
                  onChangeText={(value) =>
                    handleInputChange('address.zipCode', value)
                  }
                  placeholder="12345"
                  placeholderTextColor={COLORS.neutral[400]}
                  keyboardType="numeric"
                />
              </View>

              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Country</Text>
                <TextInput
                  style={styles.input}
                  value={formData.address.country}
                  onChangeText={(value) =>
                    handleInputChange('address.country', value)
                  }
                  placeholder="Country"
                  placeholderTextColor={COLORS.neutral[400]}
                />
              </View>
            </View>
          </View>

          {/* Business Features */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {i18n.t('createBusinessModal.features')}
            </Text>

            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() =>
                handleInputChange('acceptsOrders', !formData.acceptsOrders)
              }
            >
              <View
                style={[
                  styles.checkbox,
                  formData.acceptsOrders && styles.checkboxChecked,
                ]}
              >
                {formData.acceptsOrders && (
                  <View style={styles.checkboxInner} />
                )}
              </View>
              <Text style={styles.checkboxLabel}>
                {i18n.t('createBusinessModal.acceptsOrders')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() =>
                handleInputChange('hasDelivery', !formData.hasDelivery)
              }
            >
              <View
                style={[
                  styles.checkbox,
                  formData.hasDelivery && styles.checkboxChecked,
                ]}
              >
                {formData.hasDelivery && <View style={styles.checkboxInner} />}
              </View>
              <Text style={styles.checkboxLabel}>
                {i18n.t('createBusinessModal.offersDelivery')}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title={i18n.t('general.cancel')}
            onPress={handleClose}
            variant="outline"
            style={styles.cancelButton}
            disabled={loading}
          />
          <Button
            title={i18n.t('createBusinessModal.createProfile')}
            onPress={handleSubmit}
            loading={loading}
            style={styles.createButton}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    backgroundColor: COLORS.neutral[100],
  },
  closeButton: {
    padding: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[700],
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.neutral[50],
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[700],
    marginBottom: SPACING.md,
    marginTop: SPACING.lg,
  },
  inputGroup: {
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
    backgroundColor: COLORS.neutral[100],
    minHeight: 44,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.neutral[100],
    minHeight: 44,
  },
  inputWithIconText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
  },
  categoryContainer: {
    flexDirection: 'row',
    paddingVertical: SPACING.xs,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[200],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
  },
  categoryChipSelected: {
    backgroundColor: COLORS.primary[500],
    borderColor: COLORS.primary[600],
  },
  categoryChipText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
    marginLeft: SPACING.xs,
  },
  categoryChipTextSelected: {
    color: COLORS.white,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfWidth: {
    width: '48%',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.neutral[400],
    marginRight: SPACING.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    borderColor: COLORS.primary[500],
    backgroundColor: COLORS.primary[500],
  },
  checkboxInner: {
    width: 8,
    height: 8,
    borderRadius: 2,
    backgroundColor: COLORS.white,
  },
  checkboxLabel: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
    gap: SPACING.sm,
    backgroundColor: COLORS.neutral[100],
  },
  cancelButton: {
    flex: 1,
    borderColor: COLORS.neutral[400],
  },
  createButton: {
    flex: 1,
    backgroundColor: COLORS.primary[500],
  },
});
