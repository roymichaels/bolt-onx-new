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
import { X, Cannabis, MapPin, Globe, Phone, Mail } from 'lucide-react-native';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS, BUSINESS_CATEGORIES } from '@/utils/constants';
import { Business } from '@/types/business';

interface CreateBusinessModalProps {
  visible: boolean;
  onClose: () => void;
  onCreateBusiness: (businessData: Partial<Business>) => Promise<void>;
}

const BUSINESS_TYPES = [
  { value: 'retail', label: 'Retail Store' },
  { value: 'service', label: 'Service Provider' },
  { value: 'producer', label: 'Producer/Grower' },
  { value: 'education', label: 'Education' },
  { value: 'wellness', label: 'Wellness' },
  { value: 'other', label: 'Other' },
];

export default function CreateBusinessModal({
  visible,
  onClose,
  onCreateBusiness,
}: CreateBusinessModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    businessType: 'other' as Business['businessType'],
    website: '',
    email: '',
    phone: '',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: '',
    },
    tags: '',
    acceptsOrders: false,
    hasDelivery: false,
  });
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field: string, value: any) => {
    if (field.startsWith('address.')) {
      const addressField = field.split('.')[1];
      setFormData(prev => ({
        ...prev,
        address: {
          ...prev.address,
          [addressField]: value,
        },
      }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Business name is required');
      return false;
    }
    if (!formData.description.trim()) {
      Alert.alert('Error', 'Business description is required');
      return false;
    }
    if (!formData.category) {
      Alert.alert('Error', 'Please select a business category');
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
        description: formData.description.trim(),
        category: formData.category,
        businessType: formData.businessType,
        website: formData.website.trim() || undefined,
        email: formData.email.trim() || undefined,
        phone: formData.phone.trim() || undefined,
        address: formData.address.street.trim() ? formData.address : undefined,
        tags: formData.tags
          .split(',')
          .map(tag => tag.trim())
          .filter(tag => tag.length > 0),
        acceptsOrders: formData.acceptsOrders,
        hasDelivery: formData.hasDelivery,
      };

      await onCreateBusiness(businessData);
      handleClose();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create business');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      name: '',
      description: '',
      category: '',
      businessType: 'other',
      website: '',
      email: '',
      phone: '',
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: '',
        country: '',
      },
      tags: '',
      acceptsOrders: false,
      hasDelivery: false,
    });
    onClose();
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
          <Text style={styles.headerTitle}>Create Vendor Profile</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Basic Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Basic Information</Text>
            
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
              <Text style={styles.label}>Description *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.description}
                onChangeText={(value) => handleInputChange('description', value)}
                placeholder="Describe your business..."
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
                        formData.category === category && styles.categoryChipSelected,
                      ]}
                      onPress={() => handleInputChange('category', category)}
                    >
                      <Text
                        style={[
                          styles.categoryChipText,
                          formData.category === category && styles.categoryChipTextSelected,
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
                        formData.businessType === type.value && styles.categoryChipSelected,
                      ]}
                      onPress={() => handleInputChange('businessType', type.value)}
                    >
                      <Text
                        style={[
                          styles.categoryChipText,
                          formData.businessType === type.value && styles.categoryChipTextSelected,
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
          </View>

          {/* Contact Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contact Information</Text>
            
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
              <Text style={styles.label}>Email</Text>
              <View style={styles.inputWithIcon}>
                <Mail size={20} color={COLORS.neutral[400]} />
                <TextInput
                  style={styles.inputWithIconText}
                  value={formData.email}
                  onChangeText={(value) => handleInputChange('email', value)}
                  placeholder="business@example.com"
                  placeholderTextColor={COLORS.neutral[400]}
                  autoCapitalize="none"
                  keyboardType="email-address"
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
            <Text style={styles.sectionTitle}>Address</Text>
            <Text style={styles.sectionSubtitle}>Optional - only visible to approved customers</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Street Address</Text>
              <View style={styles.inputWithIcon}>
                <MapPin size={20} color={COLORS.neutral[400]} />
                <TextInput
                  style={styles.inputWithIconText}
                  value={formData.address.street}
                  onChangeText={(value) => handleInputChange('address.street', value)}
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
                  onChangeText={(value) => handleInputChange('address.city', value)}
                  placeholder="City"
                  placeholderTextColor={COLORS.neutral[400]}
                />
              </View>

              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>State</Text>
                <TextInput
                  style={styles.input}
                  value={formData.address.state}
                  onChangeText={(value) => handleInputChange('address.state', value)}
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
                  onChangeText={(value) => handleInputChange('address.zipCode', value)}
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
                  onChangeText={(value) => handleInputChange('address.country', value)}
                  placeholder="Country"
                  placeholderTextColor={COLORS.neutral[400]}
                />
              </View>
            </View>
          </View>

          {/* Business Features */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Business Features</Text>
            
            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => handleInputChange('acceptsOrders', !formData.acceptsOrders)}
            >
              <View style={[styles.checkbox, formData.acceptsOrders && styles.checkboxChecked]}>
                {formData.acceptsOrders && <View style={styles.checkboxInner} />}
              </View>
              <Text style={styles.checkboxLabel}>Accepts online orders</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => handleInputChange('hasDelivery', !formData.hasDelivery)}
            >
              <View style={[styles.checkbox, formData.hasDelivery && styles.checkboxChecked]}>
                {formData.hasDelivery && <View style={styles.checkboxInner} />}
              </View>
              <Text style={styles.checkboxLabel}>Offers delivery</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title="Cancel"
            onPress={handleClose}
            variant="outline"
            style={styles.cancelButton}
            disabled={loading}
          />
          <Button
            title="Create Vendor"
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
    backgroundColor: COLORS.neutral[900],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[800],
  },
  closeButton: {
    padding: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
    marginTop: SPACING.lg,
  },
  sectionSubtitle: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginTop: -SPACING.sm,
    marginBottom: SPACING.md,
    fontStyle: 'italic',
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
    borderColor: COLORS.neutral[700],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    backgroundColor: COLORS.neutral[800],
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
    borderColor: COLORS.neutral[700],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.neutral[800],
    minHeight: 44,
  },
  inputWithIconText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
  },
  categoryContainer: {
    flexDirection: 'row',
    paddingVertical: SPACING.xs,
  },
  categoryChip: {
    backgroundColor: COLORS.neutral[800],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[700],
  },
  categoryChipSelected: {
    backgroundColor: COLORS.primary[900],
    borderColor: COLORS.primary[700],
  },
  categoryChipText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[500],
  },
  categoryChipTextSelected: {
    color: COLORS.primary[400],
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
    borderColor: COLORS.neutral[600],
    marginRight: SPACING.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    borderColor: COLORS.primary[500],
    backgroundColor: COLORS.primary[900],
  },
  checkboxInner: {
    width: 8,
    height: 8,
    borderRadius: 2,
    backgroundColor: COLORS.primary[400],
  },
  checkboxLabel: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[800],
    gap: SPACING.sm,
  },
  cancelButton: {
    flex: 1,
  },
  createButton: {
    flex: 1,
  },
});