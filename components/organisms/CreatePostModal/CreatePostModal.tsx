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
  Alert,
  FlatList,
  Dimensions,
  TouchableWithoutFeedback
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
  Users,
  Plus,
  ChevronLeft,
  ChevronRight
} from 'lucide-react-native';
import { useGlobalState } from '@/hooks/useGlobalState';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { uploadImageToPinata, compressImage } from '@/services/pinata';
import Avatar from '@/components/ui/Avatar';
import { PostsService } from '@/services/posts/PostsService';
import EmojiPicker from '@/components/ui/EmojiPicker';
import LocationPicker from '@/components/ui/LocationPicker';
import TagPicker from '@/components/ui/TagPicker';

interface Post {
  id: string;
  username: string;
  fullName: string;
  avatar?: string;
  content: string;
  images?: string[];
  timestamp: string;
  likes: number;
  comments: number;
  isLiked: boolean;
  location?: string;
  tags?: string[];
}

interface CreatePostModalProps {
  visible: boolean;
  onClose: () => void;
  onPostCreated?: () => void;
  editMode?: boolean;
  postToEdit?: Post | null;
}

const { width } = Dimensions.get('window');
const MAX_WIDTH = Math.min(600, width * 0.9);

export default function CreatePostModal({ 
  visible, 
  onClose, 
  onPostCreated,
  editMode = false,
  postToEdit = null
}: CreatePostModalProps) {
  const { currentUser } = useGlobalState();
  const [postText, setPostText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [location, setLocation] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [privacy, setPrivacy] = useState<'public' | 'friends' | 'private'>('public');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMounted = useRef(true);
  const textInputRef = useRef<TextInput>(null);
  const [cursorPosition, setCursorPosition] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  // Set initial values when editing a post
  useEffect(() => {
    if (editMode && postToEdit && visible) {
      setPostText(postToEdit.content);
      setLocation(postToEdit.location || '');
      setTags(postToEdit.tags || []);
      
      // Handle images
      if (postToEdit.images && postToEdit.images.length > 0) {
        setImages(postToEdit.images);
      } else if (postToEdit.image) {
        setImages([postToEdit.image]);
      } else {
        setImages([]);
      }
    } else if (!editMode && visible) {
      // Reset form when opening for new post
      setPostText('');
      setImages([]);
      setLocation('');
      setTags([]);
      setPrivacy('public');
      setActiveImageIndex(0);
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
      if (editMode && postToEdit) {
        // Update existing post
        console.log('Updating post:', postToEdit.id);
        
        const success = await PostsService.updatePost(postToEdit.id, {
          content: postText.trim(),
          images: images.length > 0 ? images : null,
          location: location || null,
          tags: tags.length > 0 ? tags : null,
          visibility: privacy,
        });
        
        if (success) {
          console.log('Post updated successfully');
          
          // Clear form and close modal
          if (isMounted.current) {
            setPostText('');
            setImages([]);
            setLocation('');
            setTags([]);
            setIsSubmitting(false);
            onClose();
            onPostCreated?.();
          }
        } else {
          throw new Error('Failed to update post');
        }
      } else {
        // Create new post
        console.log('Creating new post');
        
        const post = await PostsService.createPost({
          userId: currentUser.username,
          username: currentUser.username,
          fullName: currentUser.fullName,
          avatar: currentUser.avatar || null,
          content: postText.trim(),
          images: images.length > 0 ? images : undefined,
          tags: tags.length > 0 ? tags : undefined,
          location: location || undefined,
        });
        
        if (post) {
          console.log('Post created successfully');
          
          // Clear form and close modal
          if (isMounted.current) {
            setPostText('');
            setImages([]);
            setLocation('');
            setTags([]);
            setIsSubmitting(false);
            onClose();
            onPostCreated?.();
          }
        } else {
          throw new Error('Failed to create post');
        }
      }
    } catch (error: any) {
      console.error(editMode ? 'Error updating post:' : 'Error creating post:', error);
      if (isMounted.current) {
        setIsSubmitting(false);
        Alert.alert('Error', error.message || (editMode ? 'Failed to update post. Please try again.' : 'Failed to create post. Please try again.'));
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
    const files = event.target.files;
    if (!files || files.length === 0 || isUploading || !isMounted.current) return;

    setIsUploading(true);
    
    try {
      // Process each file
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Compress image before upload
        const compressedFile = await compressImage(file, 1024, 0.8);
        
        // Upload to Pinata
        const imageUrl = await uploadImageToPinata(compressedFile);
        
        if (imageUrl && isMounted.current) {
          setImages(prev => [...prev, imageUrl]);
        }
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

  const removeImage = (index: number) => {
    if (isMounted.current) {
      setImages(prev => prev.filter((_, i) => i !== index));
      if (activeImageIndex >= index && activeImageIndex > 0) {
        setActiveImageIndex(activeImageIndex - 1);
      }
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

  const handleEmojiSelected = (emoji: string) => {
    if (textInputRef.current) {
      const newText = 
        postText.substring(0, cursorPosition) + 
        emoji + 
        postText.substring(cursorPosition);
      
      setPostText(newText);
      setCursorPosition(cursorPosition + emoji.length);
      setShowEmojiPicker(false);
      
      // Focus back on the input after selecting emoji
      setTimeout(() => {
        if (textInputRef.current) {
          textInputRef.current.focus();
        }
      }, 100);
    }
  };

  const handleLocationSelected = (selectedLocation: string) => {
    setLocation(selectedLocation);
    setShowLocationPicker(false);
  };

  const handleTagsSelected = (selectedTags: string[]) => {
    setTags(selectedTags);
    setShowTagPicker(false);
  };

  const handlePrevImage = () => {
    if (activeImageIndex > 0) {
      setActiveImageIndex(activeImageIndex - 1);
    }
  };

  const handleNextImage = () => {
    if (activeImageIndex < images.length - 1) {
      setActiveImageIndex(activeImageIndex + 1);
    }
  };

  const handleClose = () => {
    if (postText.trim() || images.length > 0 || location || tags.length > 0) {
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
              setImages([]);
              setLocation('');
              setTags([]);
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
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={e => e.stopPropagation()}>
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
              
              <ScrollView 
                style={styles.scrollContent}
                ref={scrollViewRef}
              >
                <TextInput
                  ref={textInputRef}
                  style={styles.input}
                  placeholder={`What's on your mind, ${currentUser.fullName.split(' ')[0]}?`}
                  placeholderTextColor={COLORS.neutral[300]}
                  multiline
                  value={postText}
                  onChangeText={setPostText}
                  maxLength={500}
                  autoFocus={!editMode}
                  onSelectionChange={(event) => {
                    setCursorPosition(event.nativeEvent.selection.start);
                  }}
                />
                
                {/* Location display */}
                {location ? (
                  <View style={styles.locationContainer}>
                    <MapPin size={16} color={COLORS.primary[500]} />
                    <Text style={styles.locationText}>{location}</Text>
                    <TouchableOpacity 
                      style={styles.removeButton}
                      onPress={() => setLocation('')}
                    >
                      <X size={14} color={COLORS.neutral[300]} />
                    </TouchableOpacity>
                  </View>
                ) : null}
                
                {/* Tags display */}
                {tags.length > 0 ? (
                  <View style={styles.tagsContainer}>
                    {tags.map((tag, index) => (
                      <View key={index} style={styles.tagItem}>
                        <Text style={styles.tagText}>#{tag}</Text>
                        <TouchableOpacity 
                          style={styles.removeTagButton}
                          onPress={() => setTags(tags.filter((_, i) => i !== index))}
                        >
                          <X size={12} color={COLORS.neutral[300]} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                ) : null}
                
                {/* Image carousel */}
                {images.length > 0 && (
                  <View style={styles.imagesContainer}>
                    <View style={styles.imageWrapper}>
                      <Image 
                        source={{ uri: images[activeImageIndex] }} 
                        style={styles.imagePreview} 
                        resizeMode="cover"
                      />
                      <TouchableOpacity 
                        style={styles.removeImageButton}
                        onPress={() => removeImage(activeImageIndex)}
                      >
                        <X size={16} color={COLORS.white} />
                      </TouchableOpacity>
                      
                      {/* Navigation arrows */}
                      {images.length > 1 && (
                        <>
                          {activeImageIndex > 0 && (
                            <TouchableOpacity 
                              style={[styles.navButton, styles.prevButton]}
                              onPress={handlePrevImage}
                            >
                              <ChevronLeft size={20} color={COLORS.white} />
                            </TouchableOpacity>
                          )}
                          
                          {activeImageIndex < images.length - 1 && (
                            <TouchableOpacity 
                              style={[styles.navButton, styles.nextButton]}
                              onPress={handleNextImage}
                            >
                              <ChevronRight size={20} color={COLORS.white} />
                            </TouchableOpacity>
                          )}
                        </>
                      )}
                    </View>
                    
                    {/* Image thumbnails */}
                    {images.length > 1 && (
                      <FlatList
                        data={images}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.thumbnailList}
                        renderItem={({ item, index }) => (
                          <TouchableOpacity
                            style={[
                              styles.thumbnail,
                              index === activeImageIndex && styles.activeThumbnail
                            ]}
                            onPress={() => setActiveImageIndex(index)}
                          >
                            <Image 
                              source={{ uri: item }} 
                              style={styles.thumbnailImage} 
                            />
                          </TouchableOpacity>
                        )}
                        keyExtractor={(_, index) => index.toString()}
                      />
                    )}
                  </View>
                )}
                
                {/* Image upload section */}
                {images.length === 0 && (
                  <View style={styles.uploadSection}>
                    <TouchableOpacity 
                      style={styles.uploadButton}
                      onPress={handleImageUpload}
                      disabled={isUploading}
                    >
                      {isUploading ? (
                        <ActivityIndicator size="small" color={COLORS.white} />
                      ) : (
                        <>
                          <ImageIcon size={24} color={COLORS.white} />
                          <Text style={styles.uploadButtonText}>
                            Add Photos/Videos
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                    <Text style={styles.uploadHint}>
                      Add up to 10 photos or videos
                    </Text>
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
                    disabled={isUploading || images.length >= 10}
                  >
                    <ImageIcon 
                      size={20} 
                      color={isUploading || images.length >= 10 ? COLORS.neutral[300] : COLORS.primary[500]} 
                    />
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.actionButton}
                    onPress={() => setShowEmojiPicker(true)}
                  >
                    <Smile size={20} color={COLORS.primary[500]} />
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.actionButton}
                    onPress={() => setShowLocationPicker(true)}
                  >
                    <MapPin size={20} color={location ? COLORS.primary[600] : COLORS.primary[500]} />
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.actionButton}
                    onPress={() => setShowTagPicker(true)}
                  >
                    <Hash size={20} color={tags.length > 0 ? COLORS.primary[600] : COLORS.primary[500]} />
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
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
      
      {/* Hidden file input for web */}
      {Platform.OS === 'web' && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          style={{ display: 'none' }}
          onChange={handleFileSelect}
          multiple
        />
      )}
      
      {/* Emoji Picker Modal */}
      <EmojiPicker
        visible={showEmojiPicker}
        onClose={() => setShowEmojiPicker(false)}
        onEmojiSelected={handleEmojiSelected}
      />
      
      {/* Location Picker Modal */}
      <LocationPicker
        visible={showLocationPicker}
        onClose={() => setShowLocationPicker(false)}
        onLocationSelected={handleLocationSelected}
        currentLocation={location}
      />
      
      {/* Tag Picker Modal */}
      <TagPicker
        visible={showTagPicker}
        onClose={() => setShowTagPicker(false)}
        onTagsSelected={handleTagsSelected}
        selectedTags={tags}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '95%',
    maxWidth: MAX_WIDTH,
    maxHeight: '90%',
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
    maxHeight: 500,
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
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary[500] + '10',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
  },
  locationText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    marginLeft: SPACING.xs,
    flex: 1,
  },
  removeButton: {
    padding: SPACING.xs,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: SPACING.sm,
  },
  tagItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary[500] + '10',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  tagText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
  },
  removeTagButton: {
    marginLeft: SPACING.xs,
    padding: 2,
  },
  imagesContainer: {
    marginBottom: SPACING.md,
  },
  imageWrapper: {
    position: 'relative',
    width: '100%',
    aspectRatio: 1, // Square aspect ratio
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  imagePreview: {
    width: '100%',
    height: '100%',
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
    zIndex: 10,
  },
  navButton: {
    position: 'absolute',
    top: '50%',
    transform: [{ translateY: -15 }],
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  prevButton: {
    left: 10,
  },
  nextButton: {
    right: 10,
  },
  thumbnailList: {
    maxHeight: 60,
  },
  thumbnail: {
    width: 50,
    height: 50,
    borderRadius: BORDER_RADIUS.sm,
    marginRight: SPACING.xs,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  activeThumbnail: {
    borderColor: COLORS.primary[500],
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
    borderRadius: BORDER_RADIUS.sm - 2,
  },
  uploadSection: {
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  uploadButton: {
    backgroundColor: COLORS.primary[500],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginBottom: SPACING.sm,
  },
  uploadButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    marginLeft: SPACING.sm,
  },
  uploadHint: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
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