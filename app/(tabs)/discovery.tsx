import React, { useState, useEffect, useRef } from 'react';
import { View, FlatList, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Search, MessageCircle, User, X, Clock } from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { useGlobalState } from '@/hooks/useGlobalState';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { formatTimeAgo } from '@/utils/helpers';
import { gun } from '@/services/gun';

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
  const isMounted = useRef(true);
  const { currentUser, allUsers, searchUsers } = useGlobalState();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<DiscoveryUser[]>([]);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [showSearchHistory, setShowSearchHistory] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkAuthAndLoadData();
    loadSearchHistory();

    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (searchQuery.length >= 3 && isMounted.current) {
      performSearch();
    } else if (isMounted.current) {
      setSearchResults([]);
    }
  }, [searchQuery]);

  const checkAuthAndLoadData = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
  };

  const loadSearchHistory = async () => {
    if (!currentUser) return;
    
    gun.get('onx_search_history').get(currentUser.username).once((historyData) => {
      if (historyData && historyData.searches && isMounted.current) {
        setSearchHistory(historyData.searches.slice(0, 10)); // Keep last 10 searches
      }
    });
  };

  const saveSearchToHistory = (query: string) => {
    if (!currentUser || query.length < 3 || !isMounted.current) return;

    const updatedHistory = [query, ...searchHistory.filter(h => h !== query)].slice(0, 10);
    setSearchHistory(updatedHistory);
    
    gun.get('onx_search_history').get(currentUser.username).put({
      searches: updatedHistory,
      updatedAt: new Date().toISOString()
    });
  };

  const performSearch = () => {
    if (searchQuery.length < 3 || !isMounted.current) return;

    setLoading(true);
    const results = searchUsers(searchQuery);
    if (isMounted.current) {
      setSearchResults(results);
      setLoading(false);
    }
  };

  const handleSearchFocus = () => {
    if (!isMounted.current) return;
    
    setIsSearchFocused(true);
    if (searchQuery.length === 0) {
      setShowSearchHistory(true);
    }
  };

  const handleSearchBlur = () => {
    if (!isMounted.current) return;
    
    setIsSearchFocused(false);
    setTimeout(() => {
      if (isMounted.current) {
        setShowSearchHistory(false);
      }
    }, 200);
  };

  const handleSearchSubmit = () => {
    if (searchQuery.length >= 3 && isMounted.current) {
      saveSearchToHistory(searchQuery);
      setShowSearchHistory(false);
    }
  };

  const selectHistoryItem = (query: string) => {
    if (!isMounted.current) return;
    
    setSearchQuery(query);
    setShowSearchHistory(false);
    performSearch();
  };

  const clearSearchHistory = () => {
    if (!isMounted.current) return;
    
    setSearchHistory([]);
    if (currentUser) {
      gun.get('onx_search_history').get(currentUser.username).put({
        searches: [],
        updatedAt: new Date().toISOString()
      });
    }
  };

  const openProfile = (username: string) => {
    router.push({
      pathname: '/profile/[username]',
      params: { username }
    });
  };

  const startDirectChat = (username: string) => {
    // Navigate directly to chat with this user
    router.push({
      pathname: '/(tabs)/messages',
      params: { 
        chatWith: username,
        openChat: 'true' // Flag to open chat directly
      }
    });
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
          onPress={() => startDirectChat(item.username)}
          activeOpacity={0.7}
        >
          <MessageCircle size={20} color={COLORS.primary[500]} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderSearchHistoryItem = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={styles.historyItem}
      onPress={() => selectHistoryItem(item)}
      activeOpacity={0.7}
    >
      <Clock size={16} color={COLORS.neutral[400]} />
      <Text style={styles.historyText}>{item}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Discover</Text>
        <Text style={styles.headerSubtitle}>Find and connect with people</Text>
      </View>

      <View style={styles.searchContainer}>
        <View style={[styles.searchInputContainer, isSearchFocused && styles.searchInputFocused]}>
          <Search size={20} color={COLORS.neutral[400]} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search people... (min 3 characters)"
            value={searchQuery}
            onChangeText={(text) => {
              if (isMounted.current) {
                setSearchQuery(text);
              }
            }}
            onFocus={handleSearchFocus}
            onBlur={handleSearchBlur}
            onSubmitEditing={handleSearchSubmit}
            placeholderTextColor={COLORS.neutral[400]}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity 
              onPress={() => {
                if (isMounted.current) {
                  setSearchQuery('');
                }
              }} 
              activeOpacity={0.7}
            >
              <X size={20} color={COLORS.neutral[400]} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Search History */}
      {showSearchHistory && searchHistory.length > 0 && (
        <View style={styles.searchHistoryContainer}>
          <View style={styles.searchHistoryHeader}>
            <Text style={styles.searchHistoryTitle}>Recent Searches</Text>
            <TouchableOpacity onPress={clearSearchHistory} activeOpacity={0.7}>
              <Text style={styles.clearHistoryText}>Clear</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={searchHistory}
            renderItem={renderSearchHistoryItem}
            keyExtractor={(item, index) => `${item}-${index}`}
            showsVerticalScrollIndicator={false}
            style={styles.historyList}
          />
        </View>
      )}

      {/* Search Results */}
      {searchQuery.length >= 3 && (
        <FlatList
          data={searchResults}
          renderItem={renderUser}
          keyExtractor={(item) => item.username}
          contentContainerStyle={styles.usersContainer}
          showsVerticalScrollIndicator={false}
          numColumns={1}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              {loading ? (
                <Text style={styles.loadingText}>Searching...</Text>
              ) : (
                <>
                  <User size={48} color={COLORS.neutral[400]} />
                  <Text style={styles.emptyText}>No users found</Text>
                  <Text style={styles.emptySubtext}>Try a different search term</Text>
                </>
              )}
            </View>
          }
        />
      )}

      {/* Default State */}
      {searchQuery.length < 3 && !showSearchHistory && (
        <View style={styles.defaultContainer}>
          <Search size={64} color={COLORS.neutral[300]} />
          <Text style={styles.defaultTitle}>Discover People</Text>
          <Text style={styles.defaultSubtitle}>
            Search for people by name, username, or bio.{'\n'}
            Type at least 3 characters to start searching.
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
    borderWidth: 2,
    borderColor: 'transparent',
  },
  searchInputFocused: {
    borderColor: COLORS.primary[500],
    backgroundColor: COLORS.white,
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
  },
  searchHistoryContainer: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    maxHeight: 200,
  },
  searchHistoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  searchHistoryTitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
  },
  clearHistoryText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
  },
  historyList: {
    maxHeight: 150,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  historyText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
    marginLeft: SPACING.sm,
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
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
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