import React, { useState, useRef } from 'react';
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
  Switch
} from 'react-native';
import { X, Camera, Upload, Briefcase } from 'lucide-react-native';
import Avatar from './Avatar';
import Button from './Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { uploadImageToPinata, validateFileForPinata } from '@/services/pinata';

interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (profileData: any) => void;
  currentData: {
    fullName: string;
    bio: string;
    location: string;
    avatar?: string;
    interests: string[];
    isBusiness?: boolean;
    businessName?: string;
    businessDescription?: string;
    businessCategory?: string;
    businessWebsite?: string;
  };
}

export default function EditProfileModal({ 
  visible, 
  onClose, 
  onSave, 
  currentData 
}: EditProfileModalProps) {
  const [formData, setFormData] = useState({
    fullName: currentData.fullName || '',
    bio: currentData.bio || '',
    location: currentData.location || '',
    avatar: currentData.avatar || '',
    interests: currentData.interests?.join(', ') || '',
    isBusiness: currentData.isBusiness || false,
    businessName: currentData.businessName || '',
    businessDescription: currentData.businessDescription || '',
    businessCategory: currentData.businessCategory || '',
    businessWebsite: currentData.businessWebsite || '',
  });
  const [loading, setLoading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAvatarUpload = async () => {
    if (Platform.OS === 'web') {
      // Web implementation
      if (fileInputRef.current) {
        fileInputRef.current.click();
      }
    } else {
      // Mobile implementation would use expo-image-picker
      Alert.alert('Camera', 'Camera functionality not available in web preview');
    }
  };

  const handleFileSelect = async (event: any) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      setUploadingAvatar(true);
      
      // Validate file
      await validateFileForPinata(file);
      
      // Upload to Pinata
      const imageUrl = await uploadImageToPinata(file);
      
      if (imageUrl) {
        setFormData(prev => ({ ...prev, avatar: imageUrl }));
        Alert.alert('Success', 'Avatar uploaded successfully!');
      } else {
        Alert.alert('Error', 'Failed to upload image. Please try again.');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to upload image');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async () => {
    if (!formData.fullName.trim()) {
      Alert.alert('Error', 'Full name is required');
      return;
    }

    if (formData.isBusiness && !formData.businessName.trim()) {
      Alert.alert('Error', 'Business name is required for business accounts');
      return;
    }

    setLoading(true);
    
    try {
      const profileData = {
        fullName: formData.fullName.trim(),
        bio: formData.bio.trim(),
        location: formData.location.trim(),
        avatar: formData.avatar,
        interests: formData.interests
          .split(',')
          .map(interest => interest.trim())
          .filter(interest => interest.length > 0),
        isBusiness: formData.isBusiness,
        businessName: formData.isBusiness ? formData.businessName.trim() : undefined,
        businessDescription: formData.isBusiness ? formData.businessDescription.trim() : undefined,
        businessCategory: formData.isBusiness ? formData.businessCategory.trim() : undefined,
        businessWebsite: formData.isBusiness ? formData.businessWebsite.trim() : undefined,
      };

      await onSave(profileData);
      onClose();
    } catch (error) {
      Alert.alert('Error', 'Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <X size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            <Avatar
              source={formData.avatar}
              name={formData.fullName}
              size="xl"
            />
            <TouchableOpacity 
              style={styles.avatarButton}
              onPress={handleAvatarUpload}
              disabled={uploadingAvatar}
            >
              {uploadingAvatar ? (
                <Upload size={20} color={COLORS.primary[500]} />
              ) : (
                <Camera size={20} color={COLORS.primary[500]} />
              )}
              <Text style={styles.avatarButtonText}>
                {uploadingAvatar ? 'Uploading...' : 'Change Photo'}
              </Text>
            </TouchableOpacity>
            
            {/* Hidden file input for web */}
            {Platform.OS === 'web' && (
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleFileSelect}
              />
            )}
          </View>

          {/* Business Account Toggle */}
          <View style={styles.businessSection}>
            <View style={styles.businessToggle}>
              <View style={styles.businessToggleContent}>
                <Briefcase size={24} color={COLORS.primary[500]} />
                <View style={styles.businessToggleText}>
                  <Text style={styles.businessToggleTitle}>Business Account</Text>
                  <Text style={styles.businessToggleDescription}>
                    Switch to a business account to access business features
                  </Text>
                </View>
              </View>
              <Switch
                value={formData.isBusiness}
                onValueChange={(value) => handleInputChange('isBusiness', value)}
                trackColor={{ false: COLORS.neutral[300], true: COLORS.primary[500] }}
                thumbColor={COLORS.white}
              />
            </View>
          </View>

          {/* Form Fields */}
          <View style={styles.formSection}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={formData.fullName}
                onChangeText={(value) => handleInputChange('fullName', value)}
                placeholder="Enter your full name"
                placeholderTextColor={COLORS.neutral[400]}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Bio</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.bio}
                onChangeText={(value) => handleInputChange('bio', value)}
                placeholder="Tell us about yourself..."
                placeholderTextColor={COLORS.neutral[400]}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Location</Text>
              <TextInput
                style={styles.input}
                value={formData.location}
                onChangeText={(value) => handleInputChange('location', value)}
                placeholder="Where are you located?"
                placeholderTextColor={COLORS.neutral[400]}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Interests</Text>
              <TextInput
                style={styles.input}
                value={formData.interests}
                onChangeText={(value) => handleInputChange('interests', value)}
                placeholder="Technology, Design, Photography (comma separated)"
                placeholderTextColor={COLORS.neutral[400]}
              />
              <Text style={styles.helperText}>
                Separate interests with commas
              </Text>
            </View>

            {/* Business Fields */}
            {formData.isBusiness && (
              <>
                <View style={styles.businessFieldsHeader}>
                  <Text style={styles.businessFieldsTitle}>Business Information</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Business Name</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.businessName}
                    onChangeText={(value) => handleInputChange('businessName', value)}
                    placeholder="Enter your business name"
                    placeholderTextColor={COLORS.neutral[400]}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Business Description</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={formData.businessDescription}
                    onChangeText={(value) => handleInputChange('businessDescription', value)}
                    placeholder="Describe your business..."
                    placeholderTextColor={COLORS.neutral[400]}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Business Category</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.businessCategory}
                    onChangeText={(value) => handleInputChange('businessCategory', value)}
                    placeholder="e.g., Technology, Retail, Consulting"
                    placeholderTextColor={COLORS.neutral[400]}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Website</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.businessWebsite}
                    onChangeText={(value) => handleInputChange('businessWebsite', value)}
                    placeholder="https://your-website.com"
                    placeholderTextColor={COLORS.neutral[400]}
                    autoCapitalize="none"
                    keyboardType="url"
                  />
                </View>
              </>
            )}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title="Cancel"
            onPress={onClose}
            variant="outline"
            style={styles.cancelButton}
          />
          <Button
            title="Save Changes"
            onPress={handleSave}
            loading={loading}
            style={styles.saveButton}
          />
        </View>
      </View>
    </Modal>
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
  closeButton: {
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
  avatarSection: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
    marginBottom: SPACING.lg,
  },
  avatarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary[50],
    borderRadius: BORDER_RADIUS.full,
  },
  avatarButtonText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
    marginLeft: SPACING.xs,
  },
  businessSection: {
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  businessToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primary[50],
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
  },
  businessToggleContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  businessToggleText: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  businessToggleTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  businessToggleDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginTop: 2,
  },
  formSection: {
    paddingBottom: SPACING.xl,
  },
  businessFieldsHeader: {
    marginBottom: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[100],
  },
  businessFieldsTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  inputGroup: {
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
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
    color: COLORS.neutral[900],
    backgroundColor: COLORS.white,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  helperText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginTop: SPACING.xs,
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
  saveButton: {
    flex: 1,
  },
});