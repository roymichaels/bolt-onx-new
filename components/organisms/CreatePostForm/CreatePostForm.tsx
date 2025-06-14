import React, { useState, useRef } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  ScrollView,
  Platform,
  ActivityIndicator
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

interface CreatePostFormProps {
  onPostCreated?: () => void;
}

export default function CreatePostForm({ onPostCreated }: CreatePostFormProps) {
  const { currentUser } = useGlobalState();
  const [postText, setPostText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [privacy, setPrivacy] = useState<'public' | 'friends' | 'private'>('public');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMounted = useRef(true);

  React.useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  const handlePostSubmit = async () => {
    if (!postText.trim() || !currentUser || isSubmitting) return;

    setIsSubmitting(true);
    
    try {
      const postId = generateId();
      const timestamp = new Date().toISOString();
      
      // Extract hashtags and mentions
      const hashtagRegex = /#(\w+)/g;
      const mentionRegex = /@(\w+)/g;
      
      const hashtags = Array.from(postText.matchAll(hashtagRegex), m => m[1]);
      const mentions = Array.from(postText.matchAll(mentionRegex), m => m[1]);
      
      // Create post object
      const post = {
        id: postId,
        userId: currentUser.username,
        userFullName: currentUser.fullName,
        userAvatar: currentUser.avatar,
        content: postText.trim(),
        images: images,
        createdAt: timestamp,
        updatedAt: timestamp,
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        hashtags,
        mentions,
        visibility: privacy,
      };
      
      // Store in Gun.js
      gun.get('onx_posts').get(postId).put(post);
      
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
              avatar: currentUser.avatar,
            },
            isRead: false,
            createdAt: timestamp,
            postId: postId,
          };
          
          gun.get('onx_notifications').get(username).get(notificationId).put(notification);
        });
      }
      
      // Process hashtags (add to trending)
      if (hashtags.length > 0) {
        hashtags.forEach(tag => {
          gun.get('onx_hashtags').get(tag).once((tagData) => {
            const updatedTag = {
              tag,
              count: (tagData?.count || 0) + 1,
              lastUsed: timestamp,
            };
            gun.get('onx_hashtags').get(tag).put(updatedTag);
          });
        });
      }
      
      // Clear form
      if (isMounted.current) {
        setPostText('');
        setImages([]);
        setIsSubmitting(false);
        
        // Notify parent component
        onPostCreated?.();
      }
    } catch (error) {
      console.error('Error creating post:', error);
      if (isMounted.current) {
        setIsSubmitting(false);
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
      console.log('Image picker not available in web preview');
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
        setImages(prev => [...prev, imageUrl]);
      }
    } catch (error) {
      console.error('Image upload error:', error);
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

  const removeImage = (index: number) => {
    if (isMounted.current) {
      setImages(prev => prev.filter((_, i) => i !== index));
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

  if (!currentUser) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          {currentUser.avatar ? (
            <Image source={{ uri: currentUser.avatar }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>
                {currentUser.fullName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </View>
        
        <TouchableOpacity 
          style={styles.privacySelector} 
          onPress={togglePrivacy}
          activeOpacity={0.7}
        >
          {getPrivacyIcon()}
          <Text style={styles.privacyText}>{getPrivacyText()}</Text>
        </TouchableOpacity>
      </View>
      
      <TextInput
        style={styles.input}
        placeholder={`What's on your mind, ${currentUser.fullName.split(' ')[0]}?`}
        placeholderTextColor={COLORS.neutral[300]}
        multiline
        value={postText}
        onChangeText={setPostText}
        maxLength={500}
      />
      
      {images.length > 0 && (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.imagesContainer}
        >
          {images.map((image, index) => (
            <View key={index} style={styles.imageWrapper}>
              <Image source={{ uri: image }} style={styles.imagePreview} />
              <TouchableOpacity 
                style={styles.removeImageButton}
                onPress={() => removeImage(index)}
              >
                <X size={16} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
      
      <View style={styles.footer}>
        <View style={styles.actions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={handleImageUpload}
            disabled={isUploading}
          >
            {isUploading ? (
              <ActivityIndicator size="small" color={COLORS.primary[500]} />
            ) : (
              <ImageIcon size={20} color={COLORS.primary[500]} />
            )}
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
          onPress={handlePostSubmit}
          disabled={!postText.trim() || isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={COLORS.white} />
          ) : (
            <>
              <Send size={16} color={COLORS.white} />
              <Text style={styles.postButtonText}>Post</Text>
            </>
          )}
        </TouchableOpacity>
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
      
      {postText.length > 0 && (
        <Text style={styles.charCount}>
          {postText.length}/500
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
  },
  avatar: {
    width: 40,
    height: 40,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary[500],
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
  },
  privacySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[100],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  privacyText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[300],
    marginLeft: SPACING.xs,
  },
  input: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: SPACING.sm,
  },
  imagesContainer: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
  },
  imageWrapper: {
    position: 'relative',
    marginRight: SPACING.sm,
  },
  imagePreview: {
    width: 100,
    height: 100,
    borderRadius: BORDER_RADIUS.md,
  },
  removeImageButton: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
    paddingTop: SPACING.sm,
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
  charCount: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    textAlign: 'right',
    marginTop: SPACING.xs,
  },
});