import React, { useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  Image,
} from 'react-native';
import { Plus } from 'lucide-react-native';
import { router } from 'expo-router';
import { useStories } from '@/hooks/useStories';
import { useGlobalState } from '@/hooks/useGlobalState';
import Avatar from '@/components/ui/Avatar';
import StoryViewer from '@/components/organisms/StoryViewer/StoryViewer';
import { COLORS, SPACING, FONT_SIZES } from '@/utils/constants';
import { isAdminOrAbove } from '@/utils/helpers';
import { Story, UserRole } from '@/types';

interface StoriesListProps {
  userId?: string;
  userRole?: string; // <- optional to prevent type errors if not passed
}

export default function StoriesList({ userId, userRole }: StoriesListProps) {
  const { stories, deleteStory, refresh } = useStories(userId);
  const { allUsers, currentUser } = useGlobalState();
  const [activeStory, setActiveStory] = useState<Story | null>(null);

  const canPost =
    !!currentUser &&
    (!userId ||
      currentUser.username === userId ||
      isAdminOrAbove(currentUser.role as UserRole));

  const getUser = (userId: string) =>
    allUsers.find((u) => u.username === userId);

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {canPost && (
          <TouchableOpacity
            style={styles.storyItem}
            onPress={() => router.push('/stories/create')}
          >
            <View style={styles.addStoryButton}>
              <Plus size={24} color={COLORS.primary[500]} />
            </View>
            <Text style={styles.storyUsername}>Add Story</Text>
          </TouchableOpacity>
        )}
        {stories.map((story) => {
          const user = getUser(story.userId);
          return (
            <TouchableOpacity
              key={story.id}
              style={styles.storyItem}
              onPress={() => setActiveStory(story)}
            >
              <View style={[styles.storyAvatar, styles.storyAvatarActive]}>
                {story.mediaUrl ? (
                  <Image
                    source={{ uri: story.mediaUrl }}
                    style={styles.storyImage}
                  />
                ) : (
                  <Avatar
                    source={user?.avatar}
                    name={user?.fullName || story.userId}
                    size="md"
                  />
                )}
              </View>
              <Text style={styles.storyUsername} numberOfLines={1}>
                {user?.username || story.userId}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <StoryViewer
        visible={!!activeStory}
        story={activeStory}
        onClose={() => setActiveStory(null)}
        userAvatar={
          activeStory ? getUser(activeStory.userId)?.avatar : undefined
        }
        userName={
          activeStory ? getUser(activeStory.userId)?.fullName : undefined
        }
        canDelete={
          !!activeStory &&
          !!currentUser &&
          (activeStory.userId === currentUser.username ||
            isAdminOrAbove(currentUser.role as UserRole))
        }
        onDelete={async () => {
          if (activeStory) {
            await deleteStory(activeStory.id);
            setActiveStory(null);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    width: '100%',
  },
  storyItem: {
    alignItems: 'center',
    marginHorizontal: SPACING.sm,
    width: 70,
  },
  storyAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: SPACING.xs,
    padding: 2,
  },
  storyAvatarActive: {
    borderWidth: 2,
    borderColor: COLORS.primary[500],
  },
  storyImage: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
  },
  addStoryButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.neutral[200],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  storyUsername: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[300],
    textAlign: 'center',
  },
});
