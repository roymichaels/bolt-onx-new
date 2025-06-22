import React, { useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Text,
} from 'react-native';
import { Plus } from 'lucide-react-native';
import { router } from 'expo-router';
import { useBanners } from '@/hooks/useBanners';
import { useGlobalState } from '@/hooks/useGlobalState';
import StoryViewer from '@/components/organisms/StoryViewer/StoryViewer';
import Avatar from '@/components/ui/Avatar';
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from '@/utils/constants';
import { isAdminOrAbove } from '@/utils/helpers';
import { Banner, UserRole } from '@/types';

interface BannerListProps {
  userId?: string;
  userRole?: string;
}

export default function BannerList({ userId, userRole }: BannerListProps) {
  const { banners, deleteBanner } = useBanners(userId);
  const { allUsers, currentUser } = useGlobalState();
  const [activeBanner, setActiveBanner] = useState<Banner | null>(null);

  const canPost =
    !!currentUser &&
    (!userId ||
      currentUser.username === userId ||
      isAdminOrAbove(currentUser.role as UserRole));

  const getUser = (id: string) => allUsers.find(u => u.username === id);

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {canPost && (
          <TouchableOpacity
            style={styles.bannerItem}
            onPress={() => router.push('/banners/create')}
          >
            <View style={styles.addBanner}>
              <Plus size={24} color={COLORS.primary[500]} />
            </View>
            <Text style={styles.bannerUsername}>Add Banner</Text>
          </TouchableOpacity>
        )}
        {banners.map(banner => {
          const user = getUser(banner.userId);
          return (
            <TouchableOpacity
              key={banner.id}
              style={styles.bannerItem}
              onPress={() => setActiveBanner(banner)}
            >
              <View style={styles.bannerImageWrapper}>
                {banner.mediaUrl ? (
                  <Image
                    source={{ uri: banner.mediaUrl }}
                    style={styles.bannerImage}
                  />
                ) : (
                  <Avatar
                    source={user?.avatar}
                    name={user?.fullName || banner.userId}
                    size="md"
                  />
                )}
              </View>
              <Text style={styles.bannerUsername} numberOfLines={1}>
                {user?.username || banner.userId}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <StoryViewer
        visible={!!activeBanner}
        story={activeBanner as any}
        onClose={() => setActiveBanner(null)}
        userAvatar={activeBanner ? getUser(activeBanner.userId)?.avatar : undefined}
        userName={activeBanner ? getUser(activeBanner.userId)?.fullName : undefined}
        canDelete={
          !!activeBanner &&
          !!currentUser &&
          (activeBanner.userId === currentUser.username ||
            isAdminOrAbove(currentUser.role as UserRole))
        }
        onDelete={async () => {
          if (activeBanner) {
            await deleteBanner(activeBanner.id);
            setActiveBanner(null);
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
  bannerItem: {
    alignItems: 'center',
    marginHorizontal: SPACING.sm,
    width: 160,
  },
  bannerImageWrapper: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.xs,
    overflow: 'hidden',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  addBanner: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.neutral[200],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  bannerUsername: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[300],
    textAlign: 'center',
  },
});
