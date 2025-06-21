import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { MessageCircle, User } from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useBusinesses } from '@/hooks/useBusiness';
import BusinessList from '@/components/organisms/BusinessList/BusinessList';
import { Business } from '@/types/business';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import IconButton from '@/components/ui/IconButton';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { formatTimeAgo, isAdminOrAbove } from '@/utils/helpers';
import { UserRole } from '@/types';
import { eventEmitter } from '@/utils';
import { gun } from '@/services/gun';
import i18n from '@/i18n';

interface DiscoveryUser {
  username: string;
  fullName: string;
  avatar?: string;
  bio?: string;
  interests?: string[];
  location?: string;
  isOnline: boolean;
  lastSeen: string;
  joinedAt: string;
}

export default function DiscoveryScreen() {
  const isMounted = useRef(true);
  const { currentUser, allUsers, searchUsers } = useGlobalState();
  const { businesses, searchBusinesses } = useBusinesses();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<DiscoveryUser[]>([]);
  const [businessResults, setBusinessResults] = useState<Business[]>([]);

  useEffect(() => {
    checkAuthAndLoadData();

    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isMounted.current) return;

    if (searchQuery.trim()) {
      performSearch();
    } else {
      setSearchResults([]);
      setBusinessResults([]);
    }
  }, [searchQuery, businesses]);

  const checkAuthAndLoadData = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
  };

  const performSearch = () => {
    if (!searchQuery.trim() || !isMounted.current) return;

    const results = searchUsers(searchQuery);
    const bizResults = searchBusinesses(searchQuery);
    if (isMounted.current) {
      setSearchResults(results);
      setBusinessResults(bizResults);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleUserPress = (user: DiscoveryUser) => {
    if (
      currentUser?.role !== UserRole.Vendor &&
      !currentUser?.role?.includes('vendor') &&
      !isAdminOrAbove(currentUser?.role as UserRole)
    ) {
      return;
    }
    eventEmitter.emit('openProfileModal', {
      username: user.username,
      fullName: user.fullName,
      avatar: user.avatar,
      bio: user.bio,
      interests: user.interests,
      location: user.location,
      isOnline: user.isOnline,
      lastSeen: user.lastSeen,
      joinedAt: user.joinedAt,
    });
  };

  const handleBusinessPress = (business: Business) => {
    router.push(`/${business.slug}`);
  };

  const startDirectChat = (username: string) => {
    // Navigate directly to chat with this user
    router.push({
      pathname: '/(tabs)/messages',
      params: {
        chatWith: username,
        openChat: 'true', // Flag to open chat directly
      },
    });
  };

  const renderUser = ({ item }: { item: DiscoveryUser }) => (
    <View style={styles.userCard}>
      <TouchableOpacity
        style={styles.userHeader}
        onPress={() => handleUserPress(item)}
        activeOpacity={0.7}
      >
        <Avatar
          source={item.avatar}
          name={item.fullName}
          size="lg"
          showOnlineStatus
          isOnline={item.isOnline}
        />
        <View style={styles.userInfo}>
          <Text style={styles.fullName}>{item.fullName}</Text>
          <Text style={styles.username}>@{item.username}</Text>
          {item.location && (
            <Text style={styles.location}>{item.location}</Text>
          )}
          <Text style={styles.joinedDate}>
            {i18n.t('profileScreen.joined')} {formatTimeAgo(item.joinedAt)}
          </Text>
        </View>
      </TouchableOpacity>

      {item.bio && (
        <TouchableOpacity
          onPress={() => handleUserPress(item)}
          activeOpacity={0.7}
        >
          <Text style={styles.bio}>{item.bio}</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.interests}
        onPress={() => handleUserPress(item)}
        activeOpacity={0.7}
      >
        {Array.isArray(item.interests) &&
          item.interests.slice(0, 3).map((tag) => (
            <View key={tag} style={styles.interestTag}>
              <Text style={styles.interestText}>{tag}</Text>
            </View>
          ))}
        {Array.isArray(item.interests) && item.interests.length > 3 && (
          <Text style={styles.moreInterests}>+{item.interests.length - 3}</Text>
        )}
      </TouchableOpacity>

      <View style={styles.userActions}>
        <Button
          title={i18n.t('discoveryScreen.viewProfile')}
          onPress={() => handleUserPress(item)}
          variant="outline"
          size="sm"
          style={styles.profileButton}
        />
        <IconButton
          icon={<MessageCircle size={20} color={COLORS.primary[500]} />}
          onPress={() => startDirectChat(item.username)}
          style={styles.quickChatButton}
          variant="ghost"
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <GlobalHeader
        title={i18n.t('tabs.discover')}
        subtitle={i18n.t('discoveryScreen.subtitle')}
        onSearch={handleSearch}
        searchPlaceholder={i18n.t('discoveryScreen.searchPlaceholder')}
      />

      {/* Search Results */}
      {searchQuery.trim().length > 0 && (
        <>
          <FlatList
            data={searchResults}
            renderItem={renderUser}
            keyExtractor={(item) => item.username}
            contentContainerStyle={styles.usersContainer}
            showsVerticalScrollIndicator={false}
            numColumns={1}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <>
                  <User size={48} color={COLORS.neutral[400]} />
                  <Text style={styles.emptyText}>
                    {i18n.t('discoveryScreen.noUsersFound')}
                  </Text>
                  <Text style={styles.emptySubtext}>
                    {i18n.t('discoveryScreen.tryDifferentSearch')}
                  </Text>
                </>
              </View>
            }
          />
          <BusinessList
            businesses={businessResults}
            loading={false}
            onBusinessPress={handleBusinessPress}
            onFollowPress={() => {}}
            title={i18n.t('profileScreen.businesses')}
          />
        </>
      )}

      {/* Default State */}
      {searchQuery.trim().length === 0 && (
        <View style={styles.defaultContainer}>
          <User size={64} color={COLORS.neutral[300]} />
          <Text style={styles.defaultTitle}>
            {i18n.t('discoveryScreen.defaultTitle')}
          </Text>
          <Text style={styles.defaultSubtitle}>
            {i18n.t('discoveryScreen.defaultSubtitle')}
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  defaultContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  defaultTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  defaultSubtitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    lineHeight: 22,
  },
  usersContainer: {
    padding: SPACING.md,
  },
  userCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  userInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  fullName: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  username: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginBottom: SPACING.xs,
  },
  location: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  joinedDate: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    marginTop: SPACING.xs,
  },
  bio: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  interests: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  interestTag: {
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  interestText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
  },
  moreInterests: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  userActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  profileButton: {
    flex: 1,
  },
  quickChatButton: {
    padding: SPACING.sm,
    backgroundColor: COLORS.primary[50],
    borderRadius: BORDER_RADIUS.md,
    marginLeft: SPACING.sm,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    marginTop: SPACING.md,
  },
  emptySubtext: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
});
