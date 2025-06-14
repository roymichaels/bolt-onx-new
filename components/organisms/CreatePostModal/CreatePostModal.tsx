import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  ScrollView,
  Platform,
  ActivityIndicator,
  Modal,
  Alert
} from 'react-native';
import { 
  Image as ImageIcon, 
  X, 
  Camera, 
  Send, 
  Smile, 
  MapPin, 
  Hash, 
  AtSign,
  Globe,
  Lock,
  Users
} from 'lucide-react-native';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import { generateId } from '@/utils/helpers';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { uploadImageToPinata, compressImage } from '@/services/pinata';
import Avatar from '@/components/ui/Avatar';

interface Post {
  id: string;
  username: string;
  fullName: string;
  avatar?: string;
  content: string;
  image?: string;
  timestamp: string;
  likes: number;
  comments: number;
  isLiked: boolean;
}

interface CreatePostModalProps {
  visible: boolean;
  onClose: () => void;
  onPostCreated?: () => void;
  editMode?: boolean;
  postToEdit?: Post | null;
}

export default function CreatePostModal({ 
  visible, 
  onClose, 
  onPostCreated,
  editMode = false,
  postToEdit = null
}: CreatePostModalProps) {
  const { currentUser } = useGlobalState();
  const [postText, setPostText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [privacy, setPrivacy] = useState<'public' | 'friends' | 'private'>('public');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMounted = useRef(true);

  // Set initial values when editing a post
  useEffect(() => {
    if (editMode && postToEdit && visible) {
      setPostText(postToEdit.content);
      setImageUrl(postToEdit.image || '');
    } else if (!editMode && visible) {
      // Reset form when opening for new post
      setPostText('');
      setImageUrl('');
      setPrivacy('public');
    }
  }, [editMode, postToEdit, visible]);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  const handleSubmit = async () => {
    if (!postText.trim() || !currentUser || isSubmitting) return;

    setIsSubmitting(true);
    
    try {
      const timestamp = new Date().toISOString();
      
      // Extract hashtags and mentions
      const hashtagRegex = /#(\w+)/g;
      const mentionRegex = /@(\w+)/g;
      
      const hashtags = Array.from(postText.matchAll(hashtagRegex), m => m[1]);
      const mentions = Array.from(postText.matchAll(mentionRegex), m => m[1]);
      
      if (editMode && postToEdit) {
        // Update existing post
        console.log('Updating post:', postToEdit.id);
        
        const updatedPost = {
          content: postText.trim(),
          image: imageUrl || null,
          updatedAt: timestamp,
          hashtags,
          mentions,
          visibility: privacy,
        };
        
        // Update in Gun.js
        gun.get('onx_posts').get(postToEdit.id).put(updatedPost, (ack) => {
          if (ack.err) {
            console.error('Error updating post:', ack.err);
            Alert.alert('Error', 'Failed to update post. Please try again.');
            return;
          }
          
          console.log('Post updated successfully');
          
          // Clear form and close modal
          if (isMounted.current) {
            setPostText('');
            setImageUrl('');
            setIsSubmitting(false);
            onClose();
            onPostCreated?.();
          }
        });
      } else {
        // Create new post
        const postId = generateId();
        console.log('Creating new post:', postId);
        
        const post = {
          id: postId,
          userId: currentUser.username,
          username: currentUser.username,
          fullName: currentUser.fullName,
          avatar: currentUser.avatar || null,
          content: postText.trim(),
          image: imageUrl || null,
          timestamp,
          likes: 0,
          comments: 0,
          shares: 0,
          hashtags,
          mentions,
          visibility: privacy,
        };
        
        // Store in Gun.js
        gun.get('onx_posts').get(postId).put(post, (ack) => {
          if (ack.err) {
            console.error('Error creating post:', ack.err);
            Alert.alert('Error', 'Failed to create post. Please try again.');
            return;
          }
          
          console.log('Post created successfully');
          
          // Update user's post count
          gun.get('onx_users').get(currentUser.username).once((userData) => {
            if (userData) {
              const currentCount = userData.postsCount || 0;
              gun.get('onx_users').get(currentUser.username).get('postsCount').put(currentCount + 1);
            }
          });
          
          // Process mentions (notify mentioned users)
          if (mentions.length > 0) {
            mentions.forEach(username => {
              const notificationId = generateId();
              const notification = {
                id: notificationId,
                type: 'mention',
                title: `${currentUser.fullName} mentioned you in a post`,
                content: postText.length > 100 ? postText.substring(0, 97) + '...' : postText,
                fromUser: {
                  username: currentUser.username,
                  fullName: currentUser.fullName,
                  avatar: currentUser.avatar || null,
                },
                isRead: false,
                createdAt: timestamp,
                postId,
              };
              
              gun.get('onx_notifications').get(username).get(notificationId).put(notification);
            });
          }
          
          // Clear form and close modal
          if (isMounted.current) {
            setPostText('');
            setImageUrl('');
            setIsSubmitting(false);
            onClose();
            onPostCreated?.();
          }
        });
      }
    } catch (error) {
      console.error(editMode ? 'Error updating post:' : 'Error creating post:', error);
      if (isMounted.current) {
        setIsSubmitting(false);
        Alert.alert('Error', editMode ? 'Failed to update post. Please try again.' : 'Failed to create post. Please try again.');
      }
    }
  };

  const handleImageUpload = () => {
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
    if (!file || isUploading || !isMounted.current) return;

    try {
      setIsUploading(true);
      
      // Compress image before upload
      const compressedFile = await compressImage(file, 1024, 0.8);
      
      // Upload to Pinata
      const imageUrl = await uploadImageToPinata(compressedFile);
      
      if (imageUrl && isMounted.current) {
        setImageUrl(imageUrl);
      }
    } catch (error: any) {
      console.error('Image upload error:', error);
      Alert.alert('Error', error.message || 'Failed to upload image. Please try again.');
    } finally {
      if (isMounted.current) {
        setIsUploading(false);
      }
      // Clear the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removeImage = () => {
    if (isMounted.current) {
      setImageUrl('');
    }
  };

  const getPrivacyIcon = () => {
    switch (privacy) {
      case 'public':
        return <Globe size={16} color={COLORS.neutral[300]} />;
      case 'friends':
        return <Users size={16} color={COLORS.neutral[300]} />;
      case 'private':
        return <Lock size={16} color={COLORS.neutral[300]} />;
    }
  };

  const getPrivacyText = () => {
    switch (privacy) {
      case 'public':
        return 'Public';
      case 'friends':
        return 'Friends';
      case 'private':
        return 'Only me';
    }
  };

  const togglePrivacy = () => {
    if (isMounted.current) {
      setPrivacy(prev => {
        if (prev === 'public') return 'friends';
        if (prev === 'friends') return 'private';
        return 'public';
      });
    }
  };

  const handleClose = () => {
    if (postText.trim() || imageUrl) {
      // Ask for confirmation if there's unsaved content
      Alert.alert(
        'Discard Changes',
        'Are you sure you want to discard your changes?',
        [
          { text: 'Keep Editing', style: 'cancel' },
          { 
            text: 'Discard', 
            style: 'destructive',
            onPress: () => {
              setPostText('');
              setImageUrl('');
              onClose();
            }
          }
        ]
      );
    } else {
      onClose();
    }
  };

  if (!currentUser) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{editMode ? 'Edit Post' : 'Create Post'}</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <X size={24} color={COLORS.neutral[300]} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.userInfo}>
            <Avatar
              source={currentUser.avatar}
              name={currentUser.fullName}
              size="md"
            />
            
            <View style={styles.userDetails}>
              <Text style={styles.userName}>{currentUser.fullName}</Text>
              <TouchableOpacity 
                style={styles.privacySelector} 
                onPress={togglePrivacy}
                activeOpacity={0.7}
              >
                {getPrivacyIcon()}
                <Text style={styles.privacyText}>{getPrivacyText()}</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <ScrollView style={styles.scrollContent}>
            <TextInput
              style={styles.input}
              placeholder={`What's on your mind, ${currentUser.fullName.split(' ')[0]}?`}
              placeholderTextColor={COLORS.neutral[300]}
              multiline
              value={postText}
              onChangeText={setPostText}
              maxLength={500}
              autoFocus={!editMode}
            />
            
            {imageUrl ? (
              <View style={styles.imageWrapper}>
                <Image source={{ uri: imageUrl }} style={styles.imagePreview} />
                <TouchableOpacity 
                  style={styles.removeImageButton}
                  onPress={removeImage}
                >
                  <X size={16} color={COLORS.white} />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.imageInputContainer}>
                <TextInput
                  style={styles.imageInput}
                  placeholder="Image URL (optional)"
                  placeholderTextColor={COLORS.neutral[300]}
                  value={imageUrl}
                  onChangeText={setImageUrl}
                />
                <Text style={styles.orText}>OR</Text>
                <TouchableOpacity 
                  style={styles.uploadButton}
                  onPress={handleImageUpload}
                  disabled={isUploading}
                >
                  {isUploading ? (
                    <ActivityIndicator size="small" color={COLORS.white} />
                  ) : (
                    <>
                      <ImageIcon size={16} color={COLORS.white} />
                      <Text style={styles.uploadButtonText}>Upload Image</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
            
            {postText.length > 0 && (
              <Text style={styles.charCount}>
                {postText.length}/500
              </Text>
            )}
          </ScrollView>
          
          <View style={styles.footer}>
            <View style={styles.actions}>
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={handleImageUpload}
                disabled={isUploading || !!imageUrl}
              >
                <ImageIcon size={20} color={imageUrl ? COLORS.neutral[300] : COLORS.primary[500]} />
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.actionButton}>
                <Smile size={20} color={COLORS.primary[500]} />
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.actionButton}>
                <MapPin size={20} color={COLORS.primary[500]} />
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.actionButton}>
                <Hash size={20} color={COLORS.primary[500]} />
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.actionButton}>
                <AtSign size={20} color={COLORS.primary[500]} />
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity 
              style={[
                styles.postButton, 
                (!postText.trim() || isSubmitting) && styles.postButtonDisabled
              ]}
              onPress={handleSubmit}
              disabled={!postText.trim() || isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <>
                  <Send size={16} color={COLORS.white} />
                  <Text style={styles.postButtonText}>{editMode ? 'Update' : 'Post'}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
      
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
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 500,
    maxHeight: '80%',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  closeButton: {
    padding: SPACING.xs,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
  },
  userDetails: {
    marginLeft: SPACING.sm,
  },
  userName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: 2,
  },
  privacySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[100],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    alignSelf: 'flex-start',
  },
  privacyText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[300],
    marginLeft: SPACING.xs,
  },
  scrollContent: {
    maxHeight: 300,
    padding: SPACING.md,
  },
  input: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: SPACING.sm,
  },
  imageInputContainer: {
    marginBottom: SPACING.md,
  },
  imageInput: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  orText: {
    textAlign: 'center',
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginVertical: SPACING.xs,
  },
  uploadButton: {
    backgroundColor: COLORS.primary[500],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    marginLeft: SPACING.xs,
  },
  imageWrapper: {
    marginBottom: SPACING.md,
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: 200,
    borderRadius: BORDER_RADIUS.md,
  },
  removeImageButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  charCount: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    textAlign: 'right',
    marginTop: SPACING.xs,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
    padding: SPACING.md,
  },
  actions: {
    flexDirection: 'row',
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  postButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary[500],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
  },
  postButtonDisabled: {
    opacity: 0.5,
  },
  postButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    marginLeft: SPACING.xs,
  },
});