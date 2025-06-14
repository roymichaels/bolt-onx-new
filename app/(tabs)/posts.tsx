import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, I18nManager } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, Package, ShoppingBag, MapPin, Clock, DollarSign, Star } from 'lucide-react-native';
import { router } from 'expo-router';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import ImageCarousel from '@/components/ui/ImageCarousel';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatTimeAgo, formatNumber, generateId } from '@/utils/helpers';
import i18n, { isRTL } from '@/utils/i18n';

interface Post {
  id: string;
  userId: string;
  userFullName: string;
  userAvatar?: string;
  userRole: string;
  type: 'post' | 'product';
  content: string;
  images: string[];
  price?: number;
  currency?: string;
  category?: string;
  location?: string;
  isAvailable?: boolean;
  deliveryOptions: string[];
  createdAt: string;
  updatedAt: string;
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
}

export default function PostsScreen() {
  const { currentUser } = useGlobalState();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'posts' | 'products'>('all');

  // Set RTL layout if needed
  useEffect(() => {
    I18nManager.forceRTL(isRTL());
  }, []);

  useEffect(() => {
    checkAuthAndLoadPosts();
  }, []);

  const checkAuthAndLoadPosts = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
    
    loadPosts();
  };

  const loadPosts = () => {
    console.log('Loading posts...');
    
    gun.get('onx_posts').map().on((postData, postId) => {
      if (postData && postData.content) {
        console.log('Found post:', postData.content.substring(0, 50));
        
        const post: Post = {
          id: postId,
          userId: postData.userId,
          userFullName: postData.userFullName || 'Unknown User',
          userAvatar: postData.userAvatar,
          userRole: postData.userRole || 'user',
          type: postData.type || 'post',
          content: postData.content,
          images: postData.images || [],
          price: postData.price,
          currency: postData.currency || 'USD',
          category: postData.category,
          location: postData.location,
          isAvailable: postData.isAvailable !== false,
          deliveryOptions: postData.deliveryOptions || [],
          createdAt: postData.createdAt || new Date().toISOString(),
          updatedAt: postData.updatedAt || postData.createdAt || new Date().toISOString(),
          likesCount: postData.likesCount || 0,
          commentsCount: postData.commentsCount || 0,
          viewsCount: postData.viewsCount || 0,
          isLiked: false,
          isBookmarked: false,
        };

        setPosts(prev => {
          const filtered = prev.filter(p => p.id !== postId);
          return [...filtered, post].sort((a, b) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });
      }
    });

    setTimeout(() => {
      setLoading(false);
    }, 2000);
  };

  const canCreateProduct = (): boolean => {
    if (!currentUser) return false;
    const role = currentUser.role?.toLowerCase() || 'user';
    return ['vendor', 'business', 'admin', 'superadmin'].some(allowedRole => 
      role.includes(allowedRole)
    );
  };

  const handleCreatePost = () => {
    router.push('/create-post');
  };

  const handleLike = (postId: string) => {
    if (!currentUser) return;

    setPosts(prev => prev.map(post => {
      if (post.id === postId) {
        const newIsLiked = !post.isLiked;
        const newLikesCount = newIsLiked ? post.likesCount + 1 : post.likesCount - 1;
        
        // Update in Gun.js
        gun.get('onx_posts').get(postId).get('likesCount').put(newLikesCount);
        gun.get('onx_post_likes').get(postId).get(currentUser.username).put(newIsLiked ? {
          userId: currentUser.username,
          likedAt: new Date().toISOString()
        } : null);

        return {
          ...post,
          isLiked: newIsLiked,
          likesCount: newLikesCount,
        };
      }
      return post;
    }));
  };

  const handleBookmark = (postId: string) => {
    if (!currentUser) return;

    setPosts(prev => prev.map(post => {
      if (post.id === postId) {
        const newIsBookmarked = !post.isBookmarked;
        
        // Update in Gun.js
        gun.get('onx_bookmarks').get(currentUser.username).get(postId).put(newIsBookmarked ? {
          postId,
          bookmarkedAt: new Date().toISOString()
        } : null);

        return {
          ...post,
          isBookmarked: newIsBookmarked,
        };
      }
      return post;
    }));
  };

  const handleContactSeller = (post: Post) => {
    if (post.type === 'product' && post.userId !== currentUser?.username) {
      router.push({
        pathname: '/(tabs)/messages',
        params: { 
          chatWith: post.userId,
          openChat: 'true',
          productId: post.id
        }
      });
    }
  };

  const filteredPosts = posts.filter(post => {
    if (filter === 'all') return true;
    if (filter === 'posts') return post.type === 'post';
    if (filter === 'products') return post.type === 'product';
    return true;
  });

  const renderPost = ({ item }: { item: Post }) => (
    <View style={styles.postCard}>
      {/* Header */}
      <View style={[styles.postHeader, isRTL() && styles.rtlPostHeader]}>
        <Avatar
          source={item.userAvatar}
          name={item.userFullName}
          size="md"
        />
        <View style={styles.userInfo}>
          <Text style={[styles.userName, isRTL() && styles.rtlText]}>{item.userFullName}</Text>
          <View style={[styles.userMeta, isRTL() && styles.rtlUserMeta]}>
            {item.userRole !== 'user' && (
              <View style={styles.roleBadge}>
                <Text style={styles.roleText}>{item.userRole.toUpperCase()}</Text>
              </View>
            )}
            <Text style={styles.timestamp}>{formatTimeAgo(item.createdAt)}</Text>
          </View>
        </View>
        {item.type === 'product' && (
          <View style={styles.productBadge}>
            <Package size={16} color={COLORS.white} />
          </View>
        )}
      </View>

      {/* Content */}
      <Text style={[styles.content, isRTL() && styles.rtlText]}>{item.content}</Text>

      {/* Images */}
      {item.images.length > 0 && (
        <View style={styles.imagesContainer}>
          <ImageCarousel
            images={item.images}
            showIndicators={true}
            autoPlay={false}
          />
        </View>
      )}

      {/* Product Details */}
      {item.type === 'product' && (
        <View style={styles.productDetails}>
          <View style={[styles.priceContainer, isRTL() && styles.rtlPriceContainer]}>
            <DollarSign size={20} color={COLORS.success} />
            <Text style={styles.price}>
              {item.price?.toFixed(2)} {item.currency}
            </Text>
            {item.isAvailable ? (
              <View style={styles.availableBadge}>
                <Text style={styles.availableText}>{i18n.t('available')}</Text>
              </View>
            ) : (
              <View style={styles.unavailableBadge}>
                <Text style={styles.unavailableText}>{i18n.t('soldOut')}</Text>
              </View>
            )}
          </View>

          {item.category && (
            <View style={[styles.categoryContainer, isRTL() && styles.rtlCategoryContainer]}>
              <Text style={styles.categoryLabel}>{i18n.t('category')}:</Text>
              <Text style={styles.categoryValue}>{item.category}</Text>
            </View>
          )}

          {item.location && (
            <View style={[styles.locationContainer, isRTL() && styles.rtlLocationContainer]}>
              <MapPin size={16} color={COLORS.neutral[500]} />
              <Text style={styles.locationText}>{item.location}</Text>
            </View>
          )}

          {item.deliveryOptions.length > 0 && (
            <View style={styles.deliveryContainer}>
              <Text style={[styles.deliveryLabel, isRTL() && styles.rtlText]}>
                {i18n.t('deliveryOptions')}:
              </Text>
              <View style={styles.deliveryOptions}>
                {item.deliveryOptions.map((option, index) => (
                  <View key={index} style={styles.deliveryOption}>
                    <Text style={styles.deliveryOptionText}>{option}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      )}

      {/* Actions */}
      <View style={[styles.actions, isRTL() && styles.rtlActions]}>
        <TouchableOpacity 
          style={styles.actionButton} 
          onPress={() => handleLike(item.id)}
          activeOpacity={0.7}
        >
          <Star 
            size={20} 
            color={item.isLiked ? COLORS.warning : COLORS.neutral[500]}
            fill={item.isLiked ? COLORS.warning : 'transparent'}
          />
          <Text style={[styles.actionText, item.isLiked && styles.likedText]}>
            {formatNumber(item.likesCount)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} activeOpacity={0.7}>
          <Text style={styles.actionText}>{formatNumber(item.commentsCount)} {i18n.t('comments')}</Text>
        </TouchableOpacity>

        <View style={styles.rightActions}>
          {item.type === 'product' && item.userId !== currentUser?.username && item.isAvailable && (
            <Button
              title={i18n.t('contactSeller')}
              onPress={() => handleContactSeller(item)}
              variant="primary"
              size="sm"
              style={styles.contactButton}
            />
          )}
          
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={() => handleBookmark(item.id)}
            activeOpacity={0.7}
          >
            <ShoppingBag 
              size={20} 
              color={item.isBookmarked ? COLORS.primary[500] : COLORS.neutral[500]}
              fill={item.isBookmarked ? COLORS.primary[500] : 'transparent'}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{i18n.t('posts')} & {i18n.t('product')}</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>{i18n.t('loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.header, isRTL() && styles.rtlHeader]}>
        <View style={styles.headerContent}>
          <Text style={[styles.headerTitle, isRTL() && styles.rtlText]}>
            {i18n.t('posts')} & Products
          </Text>
          <Text style={[styles.headerSubtitle, isRTL() && styles.rtlText]}>
            Share content and discover products
          </Text>
        </View>
        <TouchableOpacity 
          style={styles.createButton} 
          onPress={handleCreatePost}
          activeOpacity={0.7}
        >
          <Plus size={20} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'all' && styles.activeFilterTab]}
          onPress={() => setFilter('all')}
          activeOpacity={0.7}
        >
          <Text style={[styles.filterText, filter === 'all' && styles.activeFilterText]}>
            All ({posts.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'posts' && styles.activeFilterTab]}
          onPress={() => setFilter('posts')}
          activeOpacity={0.7}
        >
          <Text style={[styles.filterText, filter === 'posts' && styles.activeFilterText]}>
            {i18n.t('posts')} ({posts.filter(p => p.type === 'post').length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'products' && styles.activeFilterTab]}
          onPress={() => setFilter('products')}
          activeOpacity={0.7}
        >
          <Text style={[styles.filterText, filter === 'products' && styles.activeFilterText]}>
            Products ({posts.filter(p => p.type === 'product').length})
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredPosts}
        renderItem={renderPost}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.postsContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Package size={48} color={COLORS.neutral[400]} />
            <Text style={[styles.emptyText, isRTL() && styles.rtlText]}>
              No {filter === 'all' ? 'posts' : filter} found
            </Text>
            <Text style={[styles.emptySubtext, isRTL() && styles.rtlText]}>
              {filter === 'products' && !canCreateProduct()
                ? 'Only vendor business users can create products'
                : 'Be the first to share something!'}
            </Text>
            {(filter !== 'products' || canCreateProduct()) && (
              <Button
                title={`${i18n.t('createPost')} ${filter === 'products' ? i18n.t('product') : i18n.t('post')}`}
                onPress={handleCreatePost}
                variant="primary"
                size="md"
                style={styles.createFirstButton}
              />
            )}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rtlHeader: {
    flexDirection: 'row-reverse',
  },
  headerContent: {
    flex: 1,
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
  rtlText: {
    textAlign: 'right',
  },
  createButton: {
    backgroundColor: COLORS.primary[500],
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  filterContainer: {
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  filterTab: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  activeFilterTab: {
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
  postsContainer: {
    padding: SPACING.md,
  },
  postCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
    overflow: 'hidden',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  rtlPostHeader: {
    flexDirection: 'row-reverse',
  },
  userInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  userName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  rtlUserMeta: {
    flexDirection: 'row-reverse',
  },
  roleBadge: {
    backgroundColor: COLORS.primary[500],
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    marginRight: SPACING.xs,
  },
  roleText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.white,
  },
  timestamp: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  productBadge: {
    backgroundColor: COLORS.success,
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[800],
    lineHeight: 22,
    padding: SPACING.md,
  },
  imagesContainer: {
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
  },
  productDetails: {
    padding: SPACING.md,
    backgroundColor: COLORS.neutral[50],
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.neutral[100],
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  rtlPriceContainer: {
    flexDirection: 'row-reverse',
  },
  price: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.success,
    marginLeft: SPACING.xs,
    marginRight: SPACING.sm,
  },
  availableBadge: {
    backgroundColor: COLORS.success,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  availableText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.white,
  },
  unavailableBadge: {
    backgroundColor: COLORS.error,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  unavailableText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.white,
  },
  categoryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  rtlCategoryContainer: {
    flexDirection: 'row-reverse',
  },
  categoryLabel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginRight: SPACING.xs,
  },
  categoryValue: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[800],
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  rtlLocationContainer: {
    flexDirection: 'row-reverse',
  },
  locationText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginLeft: SPACING.xs,
  },
  deliveryContainer: {
    marginTop: SPACING.xs,
  },
  deliveryLabel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  deliveryOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  deliveryOption: {
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  deliveryOptionText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[100],
  },
  rtlActions: {
    flexDirection: 'row-reverse',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.lg,
  },
  actionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginLeft: SPACING.xs,
  },
  likedText: {
    color: COLORS.warning,
  },
  rightActions: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  contactButton: {
    marginRight: SPACING.sm,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    textAlign: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  emptySubtext: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  createFirstButton: {
    alignSelf: 'stretch',
    marginHorizontal: SPACING.xl,
  },
});