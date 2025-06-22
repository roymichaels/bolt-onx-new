import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import {
  MessageCircle,
  Search,
  Filter,
  Flag,
  Trash2,
  CircleCheck as CheckCircle,
  User as UserIcon,
  Ban,
} from 'lucide-react-native';
import {
  COLORS,
  SPACING,
  FONT_SIZES,
  BORDER_RADIUS,
  SHADOWS,
} from '@/utils/constants';
import { gun } from '@/services/gun';
import i18n from '@/i18n';
import { useGlobalState } from '@/hooks/useGlobalState';
import Avatar from '@/components/ui/Avatar';
import { formatTimeAgo } from '@/utils/helpers';

interface ContentModerationProps {
  onRefresh: () => void;
}

const ContentModeration = ({ onRefresh }: ContentModerationProps) => {
  const isMounted = useRef(true);
  const { currentUser } = useGlobalState();
  const [flaggedContent, setFlaggedContent] = useState<any[]>([]);
  const [filteredContent, setFilteredContent] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState('all');

  useEffect(() => {
    isMounted.current = true;
    loadFlaggedContent();
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    filterContent();
  }, [searchQuery, selectedFilter, flaggedContent]);

  const loadFlaggedContent = async () => {
    if (isMounted.current) {
      setLoading(true);
    }

    try {
      const items: any[] = [];

      gun
        .get('onx_flagged_content')
        .map()
        .once((flaggedData, flaggedId) => {
          if (flaggedData) {
            items.push({
              id: flaggedId,
              ...flaggedData,
              timestamp: flaggedData.timestamp || new Date().toISOString(),
            });
          }
        });

      setTimeout(() => {
        if (isMounted.current) {
          setFlaggedContent(
            items.sort(
              (a, b) =>
                new Date(b.timestamp).getTime() -
                new Date(a.timestamp).getTime(),
            ),
          );
          setLoading(false);
        }
      }, 500);
    } catch (error) {
      console.error('Error loading flagged content:', error);
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  const filterContent = () => {
    if (!isMounted.current) return;

    let filtered = [...flaggedContent];

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.reason.toLowerCase().includes(query) ||
          item.contentId.toLowerCase().includes(query) ||
          item.reportedBy.toLowerCase().includes(query),
      );
    }

    // Apply type filter
    if (selectedFilter !== 'all') {
      filtered = filtered.filter((item) => item.type === selectedFilter);
    }

    setFilteredContent(filtered);
  };

  const handleDeleteContent = (item: any) => {
    Alert.alert(
      i18n.t('contentModeration.deleteContent'),
      i18n.t('contentModeration.deleteConfirm', { type: item.type }),
      [
        { text: i18n.t('general.cancel'), style: 'cancel' },
        {
          text: i18n.t('general.delete'),
          style: 'destructive',
          onPress: () => {
            if (item.type === 'post') {
              // Delete post
              gun.get('onx_posts').get(item.contentId).put(null);
              
              // Delete associated data
              gun.get('onx_post_likes').get(item.contentId).put(null);
              gun.get('onx_comments').get(item.contentId).put(null);
            } else if (item.type === 'comment') {
              // Delete comment
              gun.get('onx_comments').get(item.contentId).put(null);
            }
            
            // Remove from flagged content
            gun.get('onx_flagged_content').get(item.id).put(null);
            
            // Update local state
            if (isMounted.current) {
              setFlaggedContent(prev => prev.filter(content => content.id !== item.id));
            }
            
            Alert.alert(
              i18n.t('general.success'),
              i18n.t('contentModeration.deleteSuccess', { type: item.type.charAt(0).toUpperCase() + item.type.slice(1) })
            );
            onRefresh();
          },
        },
      },
    ]);
  };

  const handleIgnoreContent = (item: any) => {
    // Remove from flagged content
    gun.get('onx_flagged_content').get(item.id).put(null);

    // Update local state
    if (isMounted.current) {
      setFlaggedContent((prev) =>
        prev.filter((content) => content.id !== item.id),
      );
    }
    
    Alert.alert(
      i18n.t('general.success'),
      i18n.t('contentModeration.reviewed')
    );

    Alert.alert(i18n.t('general.success'), i18n.t('contentModeration.reviewed'));
    onRefresh();
  };

  const handleBanUser = (username: string) => {
    Alert.alert(
      i18n.t('contentModeration.banUser'),
      i18n.t('contentModeration.banConfirm', { username }),
      [
        { text: i18n.t('general.cancel'), style: 'cancel' },
        {
          text: i18n.t('contentModeration.banUser'),
          style: 'destructive',
          onPress: () => {
            gun.get('onx_user_status').get(username).put({
              status: 'banned',
              reason: 'Violation of community guidelines',
              actionBy: currentUser?.username,
              actionAt: new Date().toISOString(),
            });
            
            // Remove all flagged content for this user
            flaggedContent.forEach(item => {
              if (item.type === 'user' && item.contentId === username) {
                gun.get('onx_flagged_content').get(item.id).put(null);
              }
            });
            
            // Update local state
            if (isMounted.current) {
              setFlaggedContent(prev => prev.filter(item => !(item.type === 'user' && item.contentId === username)));
            }
            
            Alert.alert(
              i18n.t('general.success'),
              i18n.t('contentModeration.userBanned', { username })
            );
            onRefresh();
          },
        },
      },
    ]);
  };

  const renderContentItem = ({ item }: { item: any }) => (
    <View style={styles.contentItem}>
      <View style={styles.contentHeader}>
        <View
          style={[
            styles.contentType,
            {
              backgroundColor:
                item.type === 'post'
                  ? COLORS.primary[500] + '20'
                  : item.type === 'comment'
                    ? COLORS.secondary[500] + '20'
                    : COLORS.error + '20',
            },
          ]}
        >
          {item.type === 'post' && (
            <MessageCircle size={16} color={COLORS.primary[500]} />
          )}
          {item.type === 'comment' && (
            <MessageCircle size={16} color={COLORS.secondary[500]} />
          )}
          {item.type === 'user' && <UserIcon size={16} color={COLORS.error} />}
          <Text
            style={[
              styles.contentTypeText,
              {
                color:
                  item.type === 'post'
                    ? COLORS.primary[500]
                    : item.type === 'comment'
                      ? COLORS.secondary[500]
                      : COLORS.error,
              },
            ]}
          >
            {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
          </Text>
        </View>
        <Text style={styles.contentTime}>{formatTimeAgo(item.timestamp)}</Text>
      </View>

      <View style={styles.contentDetails}>
        <Text style={styles.contentId}>
          ID:{' '}
          {item.contentId.length > 20
            ? item.contentId.substring(0, 20) + '...'
            : item.contentId}
        </Text>
        <Text style={styles.contentReason}>Reason: {item.reason}</Text>
        <Text style={styles.contentReporter}>
          Reported by: {item.reportedBy}
        </Text>
      </View>

      <View style={styles.contentActions}>
        {item.type === 'user' ? (
          <TouchableOpacity
            style={[styles.contentAction, styles.banAction]}
            onPress={() => handleBanUser(item.contentId)}
          >
            <Ban size={16} color={COLORS.white} />
            <Text style={styles.banActionText}>
              {i18n.t('contentModeration.banUser')}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.contentAction, styles.deleteAction]}
            onPress={() => handleDeleteContent(item)}
          >
            <Trash2 size={16} color={COLORS.white} />
            <Text style={styles.deleteActionText}>
              {i18n.t('general.delete')}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.contentAction, styles.ignoreAction]}
          onPress={() => handleIgnoreContent(item)}
        >
          <CheckCircle size={16} color={COLORS.neutral[600]} />
          <Text style={styles.ignoreActionText}>{i18n.t('general.ignore')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Content Moderation</Text>
        <Text style={styles.subtitle}>Review and moderate flagged content</Text>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Search size={20} color={COLORS.neutral[300]} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search flagged content..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={COLORS.neutral[300]}
          />
        </View>
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedFilter === 'all' && styles.activeFilter,
            ]}
            onPress={() => setSelectedFilter('all')}
          >
            <Text
              style={[
                styles.filterText,
                selectedFilter === 'all' && styles.activeFilterText,
              ]}
            >
              {i18n.t('contentModeration.filterAll')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedFilter === 'post' && styles.activeFilter,
            ]}
            onPress={() => setSelectedFilter('post')}
          >
            <Text
              style={[
                styles.filterText,
                selectedFilter === 'post' && styles.activeFilterText,
              ]}
            >
              {i18n.t('contentModeration.filterPosts')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedFilter === 'comment' && styles.activeFilter,
            ]}
            onPress={() => setSelectedFilter('comment')}
          >
            <Text
              style={[
                styles.filterText,
                selectedFilter === 'comment' && styles.activeFilterText,
              ]}
            >
              {i18n.t('contentModeration.filterComments')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedFilter === 'user' && styles.activeFilter,
            ]}
            onPress={() => setSelectedFilter('user')}
          >
            <Text
              style={[
                styles.filterText,
                selectedFilter === 'user' && styles.activeFilterText,
              ]}
            >
              {i18n.t('contentModeration.filterUsers')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.contentList}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading flagged content...</Text>
          </View>
        ) : filteredContent.length > 0 ? (
          <FlatList
            data={filteredContent}
            renderItem={renderContentItem}
            keyExtractor={(item) => item.id}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <Flag size={48} color={COLORS.neutral[300]} />
            <Text style={styles.emptyText}>No flagged content found</Text>
            <Text style={styles.emptySubtext}>
              {searchQuery || selectedFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'All content has been moderated'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    marginBottom: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  searchContainer: {
    marginBottom: SPACING.lg,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: Platform.OS === 'ios' ? SPACING.sm : 0,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginLeft: SPACING.sm,
    paddingVertical: Platform.OS === 'ios' ? 0 : SPACING.sm,
  },
  filterContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  filterButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.neutral[100],
  },
  activeFilter: {
    backgroundColor: COLORS.primary[500],
  },
  filterText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  activeFilterText: {
    color: COLORS.white,
  },
  contentList: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    ...SHADOWS.sm,
  },
  contentItem: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
    paddingVertical: SPACING.md,
  },
  contentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  contentType: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  contentTypeText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    marginLeft: SPACING.xs,
  },
  contentTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  contentDetails: {
    marginBottom: SPACING.sm,
  },
  contentId: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  contentReason: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  contentReporter: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  contentActions: {
    flexDirection: 'row',
  },
  contentAction: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginRight: SPACING.sm,
  },
  deleteAction: {
    backgroundColor: COLORS.error,
  },
  deleteActionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.white,
    marginLeft: SPACING.xs,
  },
  banAction: {
    backgroundColor: COLORS.error,
  },
  banActionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.white,
    marginLeft: SPACING.xs,
  },
  ignoreAction: {
    backgroundColor: COLORS.neutral[100],
  },
  ignoreActionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginLeft: SPACING.xs,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  emptySubtext: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    textAlign: 'center',
  },
});

export default ContentModeration;
