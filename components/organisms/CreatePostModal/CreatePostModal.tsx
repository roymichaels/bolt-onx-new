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
} from 'react-native';
import {
  Image as ImageIcon,
  X,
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
  ChevronRight,
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useGlobalState } from '@/hooks/useGlobalState';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import {
  uploadImageToPinata,
  uploadVideoToPinata,
  uploadAudioToPinata,
  compressImage,
} from '@/services/pinata';
import Avatar from '@/components/ui/Avatar';
import { PostsService } from '@/services/posts/PostsService';
import { isAdminOrAbove } from '@/utils/helpers';
import { UserRole } from '@/types';
import EmojiPicker from '@/components/ui/EmojiPicker';
import LocationPicker from '@/components/ui/LocationPicker';
import TagPicker from '@/components/ui/TagPicker';
import MediaPickerModal from '@/components/ui/MediaPickerModal';
import { Post } from '@/types';
import i18n from '@/i18n';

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
  postToEdit = null,
}: CreatePostModalProps) {
  const { currentUser } = useGlobalState();
  const userRole = (currentUser?.role || UserRole.Client) as UserRole;
  const canPost = isAdminOrAbove(userRole);
  const [postText, setPostText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [location, setLocation] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [privacy, setPrivacy] = useState<'public' | 'friends' | 'private'>(
    'public',
  );
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMounted = useRef(true);
  const textInputRef = useRef<TextInput>(null);
  const firstName =
    currentUser?.fullName?.split(' ')[0] || currentUser?.username || '';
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
          avatar: currentUser.avatar || undefined,
          content: postText.trim(),
          images: images.length > 0 ? images : undefined,
          tags: tags.length > 0 ? tags : undefined,
          location: location || undefined,
          role: currentUser.role,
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
      console.error(
        editMode ? 'Error updating post:' : 'Error creating post:',
        error,
      );
      if (isMounted.current) {
        setIsSubmitting(false);
        Alert.alert(
          'Error',
          error.message ||
            (editMode
              ? 'Failed to update post. Please try again.'
              : 'Failed to create post. Please try again.'),
        );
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
      setShowMediaPicker(true);
    }
  };

  const pickFromLibrary = async () => {
    if (isUploading) return;
    const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (lib.status !== 'granted') {
      Alert.alert(
        i18n.t('createPostModal.permission'),
        i18n.t('createPostModal.libraryAccess'),
      );
      return;
    }

    try {
      setIsUploading(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        allowsMultipleSelection: true,
        quality: 1,
      });
      if (!result.canceled && result.assets.length > 0) {
        for (const asset of result.assets) {
          const blob = await fetch(asset.uri).then((res) => res.blob());
          const file = new File([blob], asset.fileName || 'upload', {
            type: blob.type,
          });

          let url: string | null = null;
          if (blob.type.startsWith('video/')) {
            url = await uploadVideoToPinata(file);
          } else if (blob.type.startsWith('audio/')) {
            url = await uploadAudioToPinata(file);
          } else {
            const compressed = await compressImage(file, 1024, 0.8);
            url = await uploadImageToPinata(compressed);
          }

          if (url && isMounted.current) {
            setImages((prev) => [...prev, url]);
          }
        }
      }
    } catch (error: any) {
      console.error('Image upload error:', error);
      Alert.alert(i18n.t('general.error'), error.message || i18n.t('createPostModal.uploadFailed'));
    } finally {
      if (isMounted.current) setIsUploading(false);
    }
  };

  const pickFromCamera = async () => {
    if (isUploading) return;
    const cam = await ImagePicker.requestCameraPermissionsAsync();
    if (cam.status !== 'granted') {
      Alert.alert(i18n.t('createPostModal.permission'), i18n.t('createPostModal.cameraRequired'));
      return;
    }

    try {
      setIsUploading(true);
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        quality: 1,
      });
      if (!result.canceled && result.assets.length > 0) {
        const asset = result.assets[0];
        const blob = await fetch(asset.uri).then((res) => res.blob());
        const file = new File([blob], asset.fileName || 'photo', {
          type: blob.type,
        });

        let url: string | null = null;
        if (blob.type.startsWith('video/')) {
          url = await uploadVideoToPinata(file);
        } else if (blob.type.startsWith('audio/')) {
          url = await uploadAudioToPinata(file);
        } else {
          const compressed = await compressImage(file, 1024, 0.8);
          url = await uploadImageToPinata(compressed);
        }

        if (url && isMounted.current) {
          setImages((prev) => [...prev, url]);
        }
      }
    } catch (error: any) {
      console.error('Image upload error:', error);
      Alert.alert(i18n.t('general.error'), error.message || i18n.t('createPostModal.uploadFailed'));
    } finally {
      if (isMounted.current) setIsUploading(false);
    }
  };

  const handleFileSelect = async (event: any) => {
    const files = event.target.files;
    if (!files || files.length === 0 || isUploading || !isMounted.current)
      return;

    setIsUploading(true);

    try {
      // Process each file
      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        let url: string | null = null;
        if (file.type.startsWith('video/')) {
          url = await uploadVideoToPinata(file);
        } else if (file.type.startsWith('audio/')) {
          url = await uploadAudioToPinata(file);
        } else {
          const compressedFile = await compressImage(file, 1024, 0.8);
          url = await uploadImageToPinata(compressedFile);
        }

        if (url && isMounted.current) {
          setImages((prev) => [...prev, url]);
        }
      }
    } catch (error: any) {
      console.error('Image upload error:', error);
      Alert.alert(
        i18n.t('general.error'),
        error.message || i18n.t('createPostModal.uploadFailed'),
      );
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
      setImages((prev) => prev.filter((_, i) => i !== index));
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
        return i18n.t('createPostModal.public');
      case 'friends':
        return i18n.t('createPostModal.friends');
      case 'private':
        return i18n.t('createPostModal.onlyMe');
    }
  };

  const togglePrivacy = () => {
    if (isMounted.current) {
      setPrivacy((prev) => {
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
        i18n.t('createPostModal.discardTitle'),
        i18n.t('createPostModal.discardMessage'),
        [
          { text: i18n.t('createPostModal.keepEditing'), style: 'cancel' },
          {
            text: i18n.t('createPostModal.discard'),
            style: 'destructive',
            onPress: () => {
              setPostText('');
              setImages([]);
              setLocation('');
              setTags([]);
              onClose();
            },
          },
        ],
      );
    } else {
      onClose();
    }
  };

  if (!currentUser || !canPost) {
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
            <Text style={styles.modalTitle}>
              {editMode ? i18n.t('createPostModal.editPost') : i18n.t('createPostModal.createPost')}
            </Text>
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

          <ScrollView style={styles.scrollContent} ref={scrollViewRef}>
            {/* Image carousel - Instagram style: images first */}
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
                          index === activeImageIndex && styles.activeThumbnail,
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

            <TextInput
              ref={textInputRef}
              style={styles.input}
              placeholder={`What's on your mind, ${firstName}?`}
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
                      onPress={() =>
                        setTags(tags.filter((_, i) => i !== index))
                      }
                    >
                      <X size={12} color={COLORS.neutral[300]} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            ) : null}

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
              <Text style={styles.charCount}>{postText.length}/500</Text>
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
                  color={
                    isUploading || images.length >= 10
                      ? COLORS.neutral[300]
                      : COLORS.primary[500]
                  }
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
                <MapPin
                  size={20}
                  color={location ? COLORS.primary[600] : COLORS.primary[500]}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => setShowTagPicker(true)}
              >
                <Hash
                  size={20}
                  color={
                    tags.length > 0 ? COLORS.primary[600] : COLORS.primary[500]
                  }
                />
              </TouchableOpacity>

              <TouchableOpacity style={styles.actionButton}>
                <AtSign size={20} color={COLORS.primary[500]} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[
                styles.postButton,
                (!postText.trim() || isSubmitting) && styles.postButtonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={!postText.trim() || isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <>
                  <Send size={16} color={COLORS.white} />
                  <Text style={styles.postButtonText}>
                    {editMode ? i18n.t('createPostModal.update') : i18n.t('createPostModal.post')}
                  </Text>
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

      {/* Media Picker for mobile */}
      <MediaPickerModal
        visible={showMediaPicker}
        onClose={() => setShowMediaPicker(false)}
        onCamera={pickFromCamera}
        onLibrary={pickFromLibrary}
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
    zIndex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    zIndex: 10,
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  closeButton: {
    padding: SPACING.xs,
    zIndex: 10,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    zIndex: 5,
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
    zIndex: 100,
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
    zIndex: 100,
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
    zIndex: 5,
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
    zIndex: 5,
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
