import React, { useState, useEffect } from 'react';
import { View, FlatList, StyleSheet, Text, TextInput, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Search, MessageCircle, User } from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { useGlobalState } from '@/hooks/useGlobalState';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import { MOCK_INTERESTS } from '@/utils/constants';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { formatTimeAgo } from '@/utils/helpers';

interface DiscoveryUser {
  username: string;
  fullName: string;
  avatar?: string;
  bio?: string;
  interests: string[];
  location?: string;
  isOnline: boolean;
  lastSeen: string;
  joinedAt: string;
}

export default function DiscoveryScreen() {
  const { currentUser, allUsers, searchUsers } = useGlobalState();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthAndLoadUsers();
  }, []);

  useEffect(() => {
    // Set loading to false once we have users or after a timeout
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2000);

    if (allUsers.length > 0) {
      setLoading(false);
      clearTimeout(timer);
    }

    return () => clearTimeout(timer);
  }, [allUsers]);

  const checkAuthAndLoadUsers = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
    
    // Users are automatically loaded through global state
    setLoading(false);
  };

  const openProfile = (username: string) => {
    router.push({
      pathname: '/profile/[username]',
      params: { username }
    });
  };

  const startChat = (username: string) => {
    router.push({
      pathname: '/(tabs)/messages',
      params: { chatWith: username }
    });
  };

  const filteredUsers = (() => {
    let users = searchQuery.trim() ? searchUsers(searchQuery) : allUsers;
    
    // Filter by interests if any are selected
    if (selectedInterests.length > 0) {
      users = users.filter(user => 
        selectedInterests.some(interest => user.interests.includes(interest))
      );
    }
    
    return users;
  })();

  const toggleInterest = (interest: string) => {
    setSelectedInterests(prev => 
      prev.includes(interest)
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
  };

  const renderUser = ({ item }: { item: DiscoveryUser }) => (
    <View style={styles.userCard}>
      <TouchableOpacity 
        style={styles.userHeader}
        onPress={() => openProfile(item.username)}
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
            Joined {formatTimeAgo(item.joinedAt)}
          </Text>
        </View>
      </TouchableOpacity>

      {item.bio && (
        <TouchableOpacity onPress={() => openProfile(item.username)} activeOpacity={0.7}>
          <Text style={styles.bio}>{item.bio}</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity 
        style={styles.interests}
        onPress={() => openProfile(item.username)}
        activeOpacity={0.7}
      >
        {item.interests.slice(0, 3).map((interest, index) => (
          <View key={index} style={styles.interestTag}>
            <Text style={styles.interestText}>{interest}</Text>
          </View>
        ))}
        {item.interests.length > 3 && (
          <Text style={styles.moreInterests}>+{item.interests.length - 3}</Text>
        )}
      </TouchableOpacity>

      <View style={styles.userActions}>
        <Button
          title="View Profile"
          onPress={() => openProfile(item.username)}
          variant="outline"
          size="sm"
          style={styles.profileButton}
        />
        <TouchableOpacity 
          style={styles.quickChatButton}
          onPress={() => startChat(item.username)}
          activeOpacity={0.7}
        >
          <MessageCircle size={20} color={COLORS.primary[500]} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderInterestFilter = (interest: string) => {
    const isSelected = selectedInterests.includes(interest);
    return (
      <TouchableOpacity
        key={interest}
        style={[styles.interestFilter, isSelected && styles.selectedInterestFilter]}
        onPress={() => toggleInterest(interest)}
        activeOpacity={0.7}
      >
        <Text style={[styles.interestFilterText, isSelected && styles.selectedInterestFilterText]}>
          {interest}
        </Text>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Discovering amazing people...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Discover</Text>
        <Text style={styles.headerSubtitle}>Connect with like-minded people</Text>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Search size={20} color={COLORS.neutral[400]} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search people..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={COLORS.neutral[400]}
          />
        </View>
      </View>

      <View style={styles.filtersContainer}>
        <Text style={styles.filtersTitle}>Filter by interests:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.interestFilters}>
            {MOCK_INTERESTS.map(renderInterestFilter)}
          </View>
        </ScrollView>
      </View>

      <FlatList
        data={filteredUsers}
        renderItem={renderUser}
        keyExtractor={(item) => item.username}
        contentContainerStyle={styles.usersContainer}
        showsVerticalScrollIndicator={false}
        numColumns={1}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <User size={48} color={COLORS.neutral[400]} />
            <Text style={styles.emptyText}>No users found matching your criteria</Text>
            <Text style={styles.emptySubtext}>Try adjusting your search or filters</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginTop: 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  searchContainer: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
  },
  filtersContainer: {
    backgroundColor: COLORS.white,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  filtersTitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xs,
  },
  interestFilters: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
  },
  interestFilter: {
    backgroundColor: COLORS.neutral[200],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  interestFilterText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  selectedInterestFilter: {
    backgroundColor: COLORS.primary[500],
  },
  selectedInterestFilterText: {
    color: COLORS.white,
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