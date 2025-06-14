import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { 
  ArrowLeft, 
  Building, 
  MapPin, 
  Globe, 
  Phone, 
  Mail, 
  Star, 
  Clock, 
  Share2, 
  MessageCircle,
  Plus,
  ShoppingBag,
  Calendar,
  Megaphone,
  Tag,
  Users,
  TrendingUp,
  Award
} from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { useBusiness } from '@/hooks/useBusiness';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatTimeAgo, formatNumber } from '@/utils/helpers';
import { Business, BusinessPost } from '@/types/business';

export default function BusinessScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { 
    business, 
    posts, 
    reviews, 
    isFollowing, 
    loading, 
    followBusiness, 
    createPost 
  } = useBusiness(id);
  
  const [activeTab, setActiveTab] = useState('feed');
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [newPostData, setNewPostData] = useState({
    type: 'announcement' as BusinessPost['type'],
    title: '',
    content: '',
  });

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
    }
  };

  const goBack = () => {
    router.back();
  };

  const handleFollowPress = () => {
    followBusiness();
  };

  const handleCreatePost = async () => {
    if (!newPostData.title.trim() || !newPostData.content.trim()) {
      // Show error
      return;
    }

    try {
      await createPost(newPostData);
      setNewPostData({
        type: 'announcement',
        title: '',
        content: '',
      });
      setShowCreatePost(false);
    } catch (error) {
      console.error('Error creating post:', error);
    }
  };

  const renderPostTypeIcon = (type: BusinessPost['type']) => {
    switch (type) {
      case 'announcement':
        return <Megaphone size={16} color={COLORS.primary[500]} />;
      case 'product':
        return <ShoppingBag size={16} color={COLORS.primary[500]} />;
      case 'service':
        return <Building size={16} color={COLORS.primary[500]} />;
      case 'event':
        return <Calendar size={16} color={COLORS.primary[500]} />;
      case 'promotion':
        return <Tag size={16} color={COLORS.primary[500]} />;
      default:
        return <Megaphone size={16} color={COLORS.primary[500]} />;
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={goBack}>
            <ArrowLeft size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Business</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading business...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!business) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={goBack}>
            <ArrowLeft size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Business</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.errorContainer}>
          <Building size={48} color={COLORS.neutral[400]} />
          <Text style={styles.errorTitle}>Business Not Found</Text>
          <Text style={styles.errorDescription}>
            The business you're looking for doesn't exist or has been removed.
          </Text>
          <Button
            title="Go Back"
            onPress={goBack}
            variant="primary"
            style={styles.errorButton}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={goBack}>
          <ArrowLeft size={24} color={COLORS.neutral[600]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{business.name}</Text>
        <TouchableOpacity style={styles.shareButton}>
          <Share2 size={20} color={COLORS.neutral[600]} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Banner and Logo */}
        <View style={styles.bannerContainer}>
          {business.banner ? (
            <Image source={{ uri: business.banner }} style={styles.banner} />
          ) : (
            <View style={styles.placeholderBanner} />
          )}
          
          <View style={styles.logoContainer}>
            {business.logo ? (
              <Image source={{ uri: business.logo }} style={styles.logo} />
            ) : (
              <View style={styles.placeholderLogo}>
                <Building size={32} color={COLORS.primary[500]} />
              </View>
            )}
          </View>
        </View>

        {/* Business Info */}
        <View style={styles.businessInfo}>
          <Text style={styles.businessName}>{business.name}</Text>
          
          <View style={styles.categoryRow}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{business.category}</Text>
            </View>
            {business.isVerified && (
              <View style={styles.verifiedBadge}>
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            )}
          </View>

          <Text style={styles.businessDescription}>{business.description}</Text>

          {/* Key Metrics */}
          <View style={styles.metricsContainer}>
            <View style={styles.metricCard}>
              <ShoppingBag size={24} color={COLORS.primary[500]} />
              <Text style={styles.metricValue}>{formatNumber(business.productsCount || 0)}</Text>
              <Text style={styles.metricLabel}>Products</Text>
            </View>
            
            <View style={styles.metricCard}>
              <Star size={24} color={COLORS.warning} />
              <Text style={styles.metricValue}>{business.averageRating.toFixed(1)}</Text>
              <Text style={styles.metricLabel}>Rating</Text>
            </View>
            
            <View style={styles.metricCard}>
              <Users size={24} color={COLORS.secondary[500]} />
              <Text style={styles.metricValue}>{formatNumber(business.followersCount)}</Text>
              <Text style={styles.metricLabel}>Followers</Text>
            </View>
            
            <View style={styles.metricCard}>
              <Award size={24} color={COLORS.accent[500]} />
              <Text style={styles.metricValue}>{formatNumber(12)}</Text>
              <Text style={styles.metricLabel}>VIPs</Text>
            </View>
          </View>

          {/* Stats */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <TrendingUp size={20} color={COLORS.success} />
              <Text style={styles.statValue}>{formatNumber(1250)}</Text>
              <Text style={styles.statLabel}>Sales</Text>
            </View>
            <View style={styles.statItem}>
              <MessageCircle size={20} color={COLORS.neutral[500]} />
              <Text style={styles.statValue}>{business.reviewsCount}</Text>
              <Text style={styles.statLabel}>Reviews</Text>
            </View>
            <View style={styles.statItem}>
              <ShoppingBag size={20} color={COLORS.neutral[500]} />
              <Text style={styles.statValue}>{business.productsCount}</Text>
              <Text style={styles.statLabel}>Products</Text>
            </View>
            <View style={styles.statItem}>
              <Plus size={20} color={COLORS.neutral[500]} />
              <Text style={styles.statValue}>{formatNumber(business.followersCount)}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </View>
          </View>

          {/* Contact Info */}
          {(business.address?.street || business.phone || business.email || business.website) && (
            <View style={styles.contactInfo}>
              {business.address?.street && (
                <View style={styles.contactItem}>
                  <MapPin size={16} color={COLORS.neutral[500]} />
                  <Text style={styles.contactText}>
                    {business.address.street}, {business.address.city}, {business.address.state} {business.address.zipCode}
                  </Text>
                </View>
              )}
              
              {business.phone && (
                <TouchableOpacity style={styles.contactItem}>
                  <Phone size={16} color={COLORS.neutral[500]} />
                  <Text style={styles.contactText}>{business.phone}</Text>
                </TouchableOpacity>
              )}
              
              {business.email && (
                <TouchableOpacity style={styles.contactItem}>
                  <Mail size={16} color={COLORS.neutral[500]} />
                  <Text style={styles.contactText}>{business.email}</Text>
                </TouchableOpacity>
              )}
              
              {business.website && (
                <TouchableOpacity style={styles.contactItem}>
                  <Globe size={16} color={COLORS.neutral[500]} />
                  <Text style={styles.contactText}>{business.website}</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Business Hours */}
          {business.operatingHours && (
            <View style={styles.hoursContainer}>
              <View style={styles.sectionHeader}>
                <Clock size={16} color={COLORS.neutral[600]} />
                <Text style={styles.sectionTitle}>Business Hours</Text>
              </View>
              
              {Object.entries(business.operatingHours).map(([day, hours]) => (
                <View key={day} style={styles.hourRow}>
                  <Text style={styles.dayText}>{day.charAt(0).toUpperCase() + day.slice(1)}</Text>
                  {hours.isOpen ? (
                    <Text style={styles.hoursText}>{hours.open} - {hours.close}</Text>
                  ) : (
                    <Text style={styles.closedText}>Closed</Text>
                  )}
                </View>
              ))}
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <Button
              title={isFollowing ? 'Following' : 'Follow'}
              onPress={handleFollowPress}
              variant={isFollowing ? 'outline' : 'primary'}
              style={styles.followButton}
            />
            <Button
              title="Message"
              onPress={() => {}}
              variant="outline"
              style={styles.messageButton}
            />
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'feed' && styles.activeTab]}
            onPress={() => setActiveTab('feed')}
          >
            <Text
              style={[styles.tabText, activeTab === 'feed' && styles.activeTabText]}
            >
              Feed
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'products' && styles.activeTab]}
            onPress={() => setActiveTab('products')}
          >
            <Text
              style={[styles.tabText, activeTab === 'products' && styles.activeTabText]}
            >
              Products
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'reviews' && styles.activeTab]}
            onPress={() => setActiveTab('reviews')}
          >
            <Text
              style={[styles.tabText, activeTab === 'reviews' && styles.activeTabText]}
            >
              Reviews
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'about' && styles.activeTab]}
            onPress={() => setActiveTab('about')}
          >
            <Text
              style={[styles.tabText, activeTab === 'about' && styles.activeTabText]}
            >
              About
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content based on active tab */}
        <View style={styles.tabContent}>
          {activeTab === 'feed' && (
            <>
              {/* Create Post Section */}
              {business.ownerId === AuthService.getCurrentUser()?.username && (
                <View style={styles.createPostContainer}>
                  {!showCreatePost ? (
                    <TouchableOpacity
                      style={styles.createPostButton}
                      onPress={() => setShowCreatePost(true)}
                    >
                      <Plus size={20} color={COLORS.primary[500]} />
                      <Text style={styles.createPostText}>Create Post</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.createPostForm}>
                      <View style={styles.postTypeSelector}>
                        <TouchableOpacity
                          style={[
                            styles.postTypeOption,
                            newPostData.type === 'announcement' && styles.postTypeSelected,
                          ]}
                          onPress={() => setNewPostData(prev => ({ ...prev, type: 'announcement' }))}
                        >
                          <Megaphone size={16} color={COLORS.primary[500]} />
                          <Text style={styles.postTypeText}>Announcement</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.postTypeOption,
                            newPostData.type === 'product' && styles.postTypeSelected,
                          ]}
                          onPress={() => setNewPostData(prev => ({ ...prev, type: 'product' }))}
                        >
                          <ShoppingBag size={16} color={COLORS.primary[500]} />
                          <Text style={styles.postTypeText}>Product</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.postTypeOption,
                            newPostData.type === 'promotion' && styles.postTypeSelected,
                          ]}
                          onPress={() => setNewPostData(prev => ({ ...prev, type: 'promotion' }))}
                        >
                          <Tag size={16} color={COLORS.primary[500]} />
                          <Text style={styles.postTypeText}>Promotion</Text>
                        </TouchableOpacity>
                      </View>
                      
                      <TextInput
                        style={styles.postTitleInput}
                        placeholder="Post title"
                        value={newPostData.title}
                        onChangeText={(text) => setNewPostData(prev => ({ ...prev, title: text }))}
                        placeholderTextColor={COLORS.neutral[400]}
                      />
                      
                      <TextInput
                        style={styles.postContentInput}
                        placeholder="Write your post content..."
                        value={newPostData.content}
                        onChangeText={(text) => setNewPostData(prev => ({ ...prev, content: text }))}
                        placeholderTextColor={COLORS.neutral[400]}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                      />
                      
                      <View style={styles.postFormActions}>
                        <Button
                          title="Cancel"
                          onPress={() => setShowCreatePost(false)}
                          variant="outline"
                          size="sm"
                          style={styles.postFormButton}
                        />
                        <Button
                          title="Post"
                          onPress={handleCreatePost}
                          variant="primary"
                          size="sm"
                          style={styles.postFormButton}
                        />
                      </View>
                    </View>
                  )}
                </View>
              )}

              {/* Posts List */}
              {posts.length > 0 ? (
                <View style={styles.postsList}>
                  {posts.map((post) => (
                    <View key={post.id} style={styles.postCard}>
                      <View style={styles.postHeader}>
                        <View style={styles.postTypeContainer}>
                          {renderPostTypeIcon(post.type)}
                          <Text style={styles.postType}>
                            {post.type.charAt(0).toUpperCase() + post.type.slice(1)}
                          </Text>
                        </View>
                        <Text style={styles.postTime}>{formatTimeAgo(post.createdAt)}</Text>
                      </View>
                      
                      <Text style={styles.postTitle}>{post.title}</Text>
                      <Text style={styles.postContent}>{post.content}</Text>
                      
                      {post.images && post.images.length > 0 && (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.postImagesContainer}>
                          {post.images.map((image, index) => (
                            <Image key={index} source={{ uri: image }} style={styles.postImage} />
                          ))}
                        </ScrollView>
                      )}
                      
                      <View style={styles.postActions}>
                        <TouchableOpacity style={styles.postAction}>
                          <Star size={16} color={COLORS.neutral[500]} />
                          <Text style={styles.postActionText}>{post.likesCount}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.postAction}>
                          <MessageCircle size={16} color={COLORS.neutral[500]} />
                          <Text style={styles.postActionText}>{post.commentsCount}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.postAction}>
                          <Share2 size={16} color={COLORS.neutral[500]} />
                          <Text style={styles.postActionText}>{post.sharesCount}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <Megaphone size={48} color={COLORS.neutral[400]} />
                  <Text style={styles.emptyStateTitle}>No posts yet</Text>
                  <Text style={styles.emptyStateDescription}>
                    This business hasn't posted any updates yet.
                  </Text>
                </View>
              )}
            </>
          )}

          {activeTab === 'products' && (
            <View style={styles.productsContainer}>
              <View style={styles.productsHeader}>
                <Text style={styles.productsTitle}>Products & Services</Text>
                {business.ownerId === AuthService.getCurrentUser()?.username && (
                  <TouchableOpacity style={styles.addProductButton}>
                    <Plus size={16} color={COLORS.primary[500]} />
                    <Text style={styles.addProductText}>Add Product</Text>
                  </TouchableOpacity>
                )}
              </View>
              
              {business.productsCount > 0 ? (
                <View style={styles.productsList}>
                  {/* Sample products - would be replaced with actual products */}
                  <View style={styles.productCard}>
                    <View style={styles.productImageContainer}>
                      <Image 
                        source={{ uri: 'https://images.pexels.com/photos/90946/pexels-photo-90946.jpeg?auto=compress&cs=tinysrgb&w=300' }} 
                        style={styles.productImage} 
                      />
                    </View>
                    <View style={styles.productInfo}>
                      <Text style={styles.productName}>Premium Widget</Text>
                      <Text style={styles.productPrice}>$49.99</Text>
                      <Text style={styles.productDescription} numberOfLines={2}>
                        High-quality widget with premium features and lifetime warranty.
                      </Text>
                      <View style={styles.productMeta}>
                        <View style={styles.productRating}>
                          <Star size={14} color={COLORS.warning} fill={COLORS.warning} />
                          <Text style={styles.productRatingText}>4.8</Text>
                        </View>
                        <Text style={styles.productSales}>125 sold</Text>
                      </View>
                    </View>
                  </View>
                  
                  <View style={styles.productCard}>
                    <View style={styles.productImageContainer}>
                      <Image 
                        source={{ uri: 'https://images.pexels.com/photos/4195342/pexels-photo-4195342.jpeg?auto=compress&cs=tinysrgb&w=300' }} 
                        style={styles.productImage} 
                      />
                    </View>
                    <View style={styles.productInfo}>
                      <Text style={styles.productName}>Deluxe Service Package</Text>
                      <Text style={styles.productPrice}>$199.99</Text>
                      <Text style={styles.productDescription} numberOfLines={2}>
                        Complete service package including installation, setup, and training.
                      </Text>
                      <View style={styles.productMeta}>
                        <View style={styles.productRating}>
                          <Star size={14} color={COLORS.warning} fill={COLORS.warning} />
                          <Text style={styles.productRatingText}>4.9</Text>
                        </View>
                        <Text style={styles.productSales}>78 sold</Text>
                      </View>
                    </View>
                  </View>
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <ShoppingBag size={48} color={COLORS.neutral[400]} />
                  <Text style={styles.emptyStateTitle}>No products yet</Text>
                  <Text style={styles.emptyStateDescription}>
                    This business hasn't added any products yet.
                  </Text>
                </View>
              )}
            </View>
          )}

          {activeTab === 'reviews' && (
            <View style={styles.reviewsContainer}>
              <View style={styles.reviewsHeader}>
                <Text style={styles.reviewsTitle}>Customer Reviews</Text>
                <View style={styles.overallRating}>
                  <Text style={styles.overallRatingValue}>{business.averageRating.toFixed(1)}</Text>
                  <View style={styles.starsContainer}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star 
                        key={star} 
                        size={16} 
                        color={COLORS.warning} 
                        fill={star <= Math.round(business.averageRating) ? COLORS.warning : 'transparent'} 
                      />
                    ))}
                  </View>
                  <Text style={styles.reviewCount}>
                    Based on {business.reviewsCount} {business.reviewsCount === 1 ? 'review' : 'reviews'}
                  </Text>
                </View>
              </View>
              
              {reviews && reviews.length > 0 ? (
                <View style={styles.reviewsList}>
                  {reviews.map((review) => (
                    <View key={review.id} style={styles.reviewCard}>
                      <View style={styles.reviewHeader}>
                        <View style={styles.reviewUser}>
                          {review.userAvatar ? (
                            <Image source={{ uri: review.userAvatar }} style={styles.reviewUserAvatar} />
                          ) : (
                            <View style={styles.reviewUserAvatarPlaceholder}>
                              <Text style={styles.reviewUserInitials}>
                                {review.userName.charAt(0)}
                              </Text>
                            </View>
                          )}
                          <View style={styles.reviewUserInfo}>
                            <Text style={styles.reviewUserName}>{review.userName}</Text>
                            <Text style={styles.reviewDate}>{formatTimeAgo(review.createdAt)}</Text>
                          </View>
                        </View>
                        <View style={styles.reviewRating}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star 
                              key={star} 
                              size={14} 
                              color={COLORS.warning} 
                              fill={star <= review.rating ? COLORS.warning : 'transparent'} 
                            />
                          ))}
                        </View>
                      </View>
                      <Text style={styles.reviewTitle}>{review.title}</Text>
                      <Text style={styles.reviewContent}>{review.content}</Text>
                      {review.images && review.images.length > 0 && (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.reviewImagesContainer}>
                          {review.images.map((image, index) => (
                            <Image key={index} source={{ uri: image }} style={styles.reviewImage} />
                          ))}
                        </ScrollView>
                      )}
                      <View style={styles.reviewActions}>
                        <TouchableOpacity style={styles.reviewAction}>
                          <Text style={styles.reviewActionText}>
                            Helpful ({review.helpfulCount})
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.reviewAction}>
                          <Text style={styles.reviewActionText}>Report</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <Star size={48} color={COLORS.neutral[400]} />
                  <Text style={styles.emptyStateTitle}>No reviews yet</Text>
                  <Text style={styles.emptyStateDescription}>
                    Be the first to review this business!
                  </Text>
                  <Button
                    title="Write a Review"
                    onPress={() => {}}
                    variant="outline"
                    style={styles.emptyStateButton}
                  />
                </View>
              )}
            </View>
          )}

          {activeTab === 'about' && (
            <View style={styles.aboutContent}>
              <Text style={styles.aboutTitle}>About {business.name}</Text>
              <Text style={styles.aboutDescription}>{business.description}</Text>
              
              {business.tags && business.tags.length > 0 && (
                <View style={styles.tagsSection}>
                  <Text style={styles.tagsSectionTitle}>Tags</Text>
                  <View style={styles.tagsContainer}>
                    {business.tags.map((tag, index) => (
                      <View key={index} style={styles.tag}>
                        <Text style={styles.tagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
              
              <View style={styles.businessDetails}>
                <Text style={styles.businessDetailTitle}>Business Type</Text>
                <Text style={styles.businessDetailText}>
                  {business.businessType.charAt(0).toUpperCase() + business.businessType.slice(1)}
                </Text>
                
                <Text style={styles.businessDetailTitle}>Established</Text>
                <Text style={styles.businessDetailText}>
                  {new Date(business.createdAt).toLocaleDateString(undefined, { 
                    year: 'numeric', 
                    month: 'long' 
                  })}
                </Text>
                
                {business.acceptsOrders && (
                  <View style={styles.featureBadge}>
                    <ShoppingBag size={14} color={COLORS.success} />
                    <Text style={styles.featureBadgeText}>Accepts Online Orders</Text>
                  </View>
                )}
                
                {business.hasDelivery && (
                  <View style={styles.featureBadge}>
                    <MapPin size={14} color={COLORS.success} />
                    <Text style={styles.featureBadgeText}>Offers Delivery</Text>
                  </View>
                )}
              </View>
            </View>
          )}
        </View>
      </ScrollView>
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
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    flex: 1,
    textAlign: 'center',
  },
  shareButton: {
    padding: SPACING.sm,
  },
  headerSpacer: {
    width: 40,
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  errorTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[800],
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  errorDescription: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  errorButton: {
    minWidth: 150,
  },
  bannerContainer: {
    position: 'relative',
  },
  banner: {
    width: '100%',
    height: 180,
  },
  placeholderBanner: {
    width: '100%',
    height: 180,
    backgroundColor: COLORS.primary[100],
  },
  logoContainer: {
    position: 'absolute',
    bottom: -40,
    left: SPACING.lg,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 3,
    borderColor: COLORS.white,
    backgroundColor: COLORS.white,
    ...SHADOWS.md,
  },
  placeholderLogo: {
    width: 80,
    height: 80,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 3,
    borderColor: COLORS.white,
    backgroundColor: COLORS.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.md,
  },
  businessInfo: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl + 20, // Extra space for logo
    paddingBottom: SPACING.lg,
  },
  businessName: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  categoryBadge: {
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  categoryText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
  },
  verifiedBadge: {
    backgroundColor: COLORS.success + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  verifiedText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.success,
  },
  businessDescription: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  // Key Metrics
  metricsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
    flexWrap: 'wrap',
  },
  metricCard: {
    width: '48%',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.neutral[100],
    ...SHADOWS.sm,
  },
  metricValue: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginTop: SPACING.xs,
  },
  metricLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginTop: SPACING.xs,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.neutral[100],
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginTop: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textTransform: 'uppercase',
  },
  contactInfo: {
    marginBottom: SPACING.lg,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  contactText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
    marginLeft: SPACING.sm,
  },
  hoursContainer: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[800],
    marginLeft: SPACING.xs,
  },
  hourRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
  },
  dayText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
  },
  hoursText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
  },
  closedText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    fontStyle: 'italic',
  },
  actionButtons: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  followButton: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  messageButton: {
    flex: 1,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary[500],
  },
  tabText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  activeTabText: {
    color: COLORS.primary[500],
  },
  tabContent: {
    paddingBottom: SPACING.xxl,
  },
  createPostContainer: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    margin: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  createPostButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary[200],
    borderStyle: 'dashed',
    borderRadius: BORDER_RADIUS.md,
  },
  createPostText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    marginLeft: SPACING.sm,
  },
  createPostForm: {
    padding: SPACING.sm,
  },
  postTypeSelector: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  postTypeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    backgroundColor: COLORS.neutral[100],
  },
  postTypeSelected: {
    backgroundColor: COLORS.primary[50],
  },
  postTypeText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
    marginLeft: SPACING.xs,
  },
  postTitleInput: {
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
    marginBottom: SPACING.sm,
  },
  postContentInput: {
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
    height: 120,
    textAlignVertical: 'top',
    marginBottom: SPACING.md,
  },
  postFormActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  postFormButton: {
    marginLeft: SPACING.sm,
    minWidth: 100,
  },
  postsList: {
    padding: SPACING.md,
  },
  postCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  postTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  postType: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
    marginLeft: SPACING.xs,
  },
  postTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  postTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.xs,
  },
  postContent: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
    lineHeight: 22,
    marginBottom: SPACING.md,
  },
  postImagesContainer: {
    marginBottom: SPACING.md,
  },
  postImage: {
    width: 200,
    height: 150,
    borderRadius: BORDER_RADIUS.md,
    marginRight: SPACING.sm,
  },
  postActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[100],
    paddingTop: SPACING.sm,
  },
  postAction: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.lg,
  },
  postActionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginLeft: SPACING.xs,
  },
  // Products tab styles
  productsContainer: {
    padding: SPACING.md,
  },
  productsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  productsTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  addProductButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
  },
  addProductText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
    marginLeft: SPACING.xs,
  },
  productsList: {
    gap: SPACING.md,
  },
  productCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    flexDirection: 'row',
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  productImageContainer: {
    width: 100,
    height: 100,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  productInfo: {
    flex: 1,
    padding: SPACING.md,
  },
  productName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  productPrice: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
    marginBottom: SPACING.xs,
  },
  productDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  productMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  productRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productRatingText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
    marginLeft: SPACING.xs,
  },
  productSales: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  // Reviews tab styles
  reviewsContainer: {
    padding: SPACING.md,
  },
  reviewsHeader: {
    marginBottom: SPACING.md,
  },
  reviewsTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.sm,
  },
  overallRating: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  overallRatingValue: {
    fontSize: FONT_SIZES.xxxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  starsContainer: {
    flexDirection: 'row',
    marginVertical: SPACING.xs,
  },
  reviewCount: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  reviewsList: {
    marginTop: SPACING.md,
    gap: SPACING.md,
  },
  reviewCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    ...SHADOWS.sm,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  reviewUser: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewUserAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  reviewUserAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary[100],
    justifyContent: 'center',
    alignItems: 'center',
  },
  reviewUserInitials: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.primary[600],
  },
  reviewUserInfo: {
    marginLeft: SPACING.sm,
  },
  reviewUserName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  reviewDate: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  reviewRating: {
    flexDirection: 'row',
  },
  reviewTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.xs,
  },
  reviewContent: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
    lineHeight: 20,
    marginBottom: SPACING.sm,
  },
  reviewImagesContainer: {
    marginBottom: SPACING.sm,
  },
  reviewImage: {
    width: 100,
    height: 100,
    borderRadius: BORDER_RADIUS.md,
    marginRight: SPACING.sm,
  },
  reviewActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[100],
    paddingTop: SPACING.sm,
  },
  reviewAction: {
    marginRight: SPACING.lg,
  },
  reviewActionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.white,
    margin: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
  },
  emptyStateTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  emptyStateDescription: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  emptyStateButton: {
    minWidth: 150,
  },
  aboutContent: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    margin: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
  },
  aboutTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.md,
  },
  aboutDescription: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  tagsSection: {
    marginBottom: SPACING.lg,
  },
  tagsSectionTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[800],
    marginBottom: SPACING.sm,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tag: {
    backgroundColor: COLORS.neutral[100],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  tagText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
  },
  businessDetails: {
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[100],
    paddingTop: SPACING.md,
  },
  businessDetailTitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[800],
    marginBottom: SPACING.xs,
  },
  businessDetailText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
    marginBottom: SPACING.md,
  },
  featureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.success + '10',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    marginBottom: SPACING.sm,
    alignSelf: 'flex-start',
  },
  featureBadgeText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.success,
    marginLeft: SPACING.xs,
  },
});