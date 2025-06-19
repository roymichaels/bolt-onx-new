import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, Modal, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  Cannabis,
  MapPin,
  Globe,
  Phone,
  Star, 
  Clock, 
  Share2, 
  MessageCircle,
  Plus,
  ShoppingBag,
  Calendar,
  Megaphone,
  Tag,
  Camera
} from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { useBusiness } from '@/hooks/useBusiness';
import { useBusinessProducts } from '@/hooks/useBusinessProducts';
import { useBusinessCategories } from '@/hooks/useBusinessCategories';
import { useGlobalState } from '@/hooks/useGlobalState';
import EditBusinessImagesModal from '@/components/ui/EditBusinessImagesModal';
import Button from '@/components/ui/Button';
import ChatWidget from '@/components/ui/ChatWidget';
import ProductList from '@/components/organisms/ProductList/ProductList';
import FrostedCard from '@/components/ui/FrostedCard';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import StoriesList from '@/components/organisms/StoriesList/StoriesList';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatTimeAgo, formatNumber } from '@/utils/helpers';
import { BusinessPost, BusinessProduct } from '@/types/business';
import i18n from '@/i18n';
import { registerSW } from '@/utils/registerSW';

export default function BusinessScreen() {
  const isMounted = useRef(true);
  const { username: id } = useLocalSearchParams<{ username: string }>();
  const canGoBack = router.canGoBack();
  const { currentUser } = useGlobalState();
  const {
    business,
    posts,
    reviews,
    isFollowing,
    loading,
    followBusiness,
    createPost,
    refresh
  } = useBusiness(id);
  const { products, loading: productsLoading } = useBusinessProducts(id);
  const { categories } = useBusinessCategories(id);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categoryIds = useMemo(
    () => ['All', ...categories.map((c) => c.id)],
    [categories]
  );

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'All') return products;
    return products.filter((p) => p.categoryId === selectedCategory);
  }, [products, selectedCategory]);

  const [showEditImages, setShowEditImages] = useState(false);
  const [showHoursModal, setShowHoursModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<BusinessProduct | null>(null);
  
  // Default to the products tab so the profile feels more like an e-commerce
  // storefront when first opened
  const [activeTab, setActiveTab] = useState('products');
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [newPostData, setNewPostData] = useState({
    type: 'announcement' as BusinessPost['type'],
    title: '',
    content: '',
  });
  const canEditImages =
    currentUser &&
    business &&
    (business.ownerId === currentUser.username || business.chatRepresentatives?.includes(currentUser.username));

  useEffect(() => {
    checkAuth();

    if (Platform.OS === 'web') {
      registerSW(currentUser ? currentUser.username : undefined, id);
    }

    return () => {
      isMounted.current = false;
    };
  }, []);

  const checkAuth = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
    }
  };

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/(tabs)/discovery');
    }
  };

  const handleFollowPress = () => {
    followBusiness();
  };

  const handleCreatePost = async () => {
    if (!newPostData.title.trim() || !newPostData.content.trim() || !isMounted.current) {
      // Show error
      return;
    }

    try {
      await createPost(newPostData);
      if (isMounted.current) {
        setNewPostData({
          type: 'announcement',
          title: '',
          content: '',
        });
        setShowCreatePost(false);
      }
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
        return <Cannabis size={16} color={COLORS.primary[500]} />;
      case 'event':
        return <Calendar size={16} color={COLORS.primary[500]} />;
      case 'promotion':
        return <Tag size={16} color={COLORS.primary[500]} />;
      default:
        return <Megaphone size={16} color={COLORS.primary[500]} />;
    }
  };

  if (loading || !business) {
    return (
      <SafeAreaView style={styles.container}>
        <GlobalHeader title={i18n.t('businessScreen.vendor')} showSearch={false} />
        <FrostedCard style={styles.headerCard}>
          <View style={styles.header}>
            {canGoBack && (
              <TouchableOpacity style={styles.backButton} onPress={goBack}>
                <ArrowLeft size={24} color={COLORS.neutral[600]} />
              </TouchableOpacity>
            )}
            <View style={styles.headerSpacer} />
            <TouchableOpacity style={styles.shareButton}>
              <Share2 size={20} color={COLORS.neutral[600]} />
            </TouchableOpacity>
          </View>
        </FrostedCard>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>{i18n.t('businessScreen.loadingVendor')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const chatUsernames = business.chatRepresentatives?.length
    ? business.chatRepresentatives
    : [business.ownerId];
  return (

    <LinearGradient
      colors={[COLORS.neutral[900], COLORS.neutral[800]]}
      style={styles.background}
    >
      <SafeAreaView style={styles.container}>
        <GlobalHeader title={id} showSearch={false} />
        <FrostedCard style={styles.headerCard}>
          <View style={styles.header}>
            {canGoBack && (
              <TouchableOpacity style={styles.backButton} onPress={goBack}>
                <ArrowLeft size={24} color={COLORS.neutral[600]} />
              </TouchableOpacity>
            )}
            <View style={styles.headerSpacer} />
            <TouchableOpacity style={styles.shareButton}>
              <Share2 size={20} color={COLORS.neutral[600]} />
            </TouchableOpacity>
          </View>
        </FrostedCard>
        <FrostedCard style={styles.storiesCard}>
          <StoriesList userId={business.ownerId} />
        </FrostedCard>
        {business.banner ? (
          <Image source={{ uri: business.banner }} style={styles.banner} />
        ) : null}

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Business Info */}
          <FrostedCard style={styles.businessInfo}>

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

            <View style={styles.infoButtons}>
              {business.operatingHours && (
                <TouchableOpacity
                  style={styles.infoButton}
                  onPress={() => setShowHoursModal(true)}
                >
                  <Clock size={20} color={COLORS.neutral[600]} />
                </TouchableOpacity>
              )}
              {business.address?.street && (
                <TouchableOpacity style={styles.infoButton}>
                  <MapPin size={20} color={COLORS.neutral[600]} />
                </TouchableOpacity>
              )}
              {business.phone && (
                <TouchableOpacity style={styles.infoButton}>
                  <Phone size={20} color={COLORS.neutral[600]} />
                </TouchableOpacity>
              )}
              {business.website && (
                <TouchableOpacity style={styles.infoButton}>
                  <Globe size={20} color={COLORS.neutral[600]} />
                </TouchableOpacity>
              )}
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              <Button
                title={isFollowing ? 'Following' : 'Follow'}
                onPress={handleFollowPress}
                variant={isFollowing ? 'outline' : 'primary'}
                style={[styles.glassyButton, styles.followButton]}
              />
              <Button
                title={i18n.t('businessScreen.message')}
                onPress={() => {}}
                variant="outline"
                style={[styles.glassyButton, styles.messageButton]}
              />
              <Button
                title={i18n.t('businessScreen.catalog')}
                onPress={() => router.push(`/${id}/catalog`)}
                style={[styles.glassyButton, styles.catalogButton]}
              />
            </View>
          </FrostedCard>

          {/* Catalog */}
          <FrostedCard style={styles.tabsCard}>
          <View style={styles.tabsContainer}>
            {/* Products tab comes first to emphasize the store front */}
            <TouchableOpacity
              style={[styles.tab, activeTab === 'products' && styles.activeTab]}
              onPress={() => {
                if (isMounted.current) {
                  setActiveTab('products');
                }
              }}
            >
              <Text
                style={[styles.tabText, activeTab === 'products' && styles.activeTabText]}
              >
                Products
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'feed' && styles.activeTab]}
              onPress={() => {
                if (isMounted.current) {
                  setActiveTab('feed');
                }
              }}
            >
              <Text
                style={[styles.tabText, activeTab === 'feed' && styles.activeTabText]}
              >
                Updates
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'reviews' && styles.activeTab]}
              onPress={() => {
                if (isMounted.current) {
                  setActiveTab('reviews');
                }
              }}
            >
              <Text
                style={[styles.tabText, activeTab === 'reviews' && styles.activeTabText]}
              >
                Reviews
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'about' && styles.activeTab]}
              onPress={() => {
                if (isMounted.current) {
                  setActiveTab('about');
                }
              }}
            >
              <Text
                style={[styles.tabText, activeTab === 'about' && styles.activeTabText]}
              >
                About
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.tabContent}>
            {false && (
              <>
                {/* Create Post Section */}
                {business.ownerId === AuthService.getCurrentUser()?.username && (
                  <View style={styles.createPostContainer}>
                    {!showCreatePost ? (
                      <TouchableOpacity
                        style={styles.createPostButton}
                        onPress={() => {
                          if (isMounted.current) {
                            setShowCreatePost(true);
                          }
                        }}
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
                            onPress={() => {
                              if (isMounted.current) {
                                setNewPostData(prev => ({ ...prev, type: 'announcement' }));
                              }
                            }}
                          >
                            <Megaphone size={16} color={COLORS.primary[500]} />
                            <Text style={styles.postTypeText}>Announcement</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[
                              styles.postTypeOption,
                              newPostData.type === 'product' && styles.postTypeSelected,
                            ]}
                            onPress={() => {
                              if (isMounted.current) {
                                setNewPostData(prev => ({ ...prev, type: 'product' }));
                              }
                            }}
                          >
                            <ShoppingBag size={16} color={COLORS.primary[500]} />
                            <Text style={styles.postTypeText}>Product</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[
                              styles.postTypeOption,
                              newPostData.type === 'promotion' && styles.postTypeSelected,
                            ]}
                            onPress={() => {
                              if (isMounted.current) {
                                setNewPostData(prev => ({ ...prev, type: 'promotion' }));
                              }
                            }}
                          >
                            <Tag size={16} color={COLORS.primary[500]} />
                            <Text style={styles.postTypeText}>Promotion</Text>
                          </TouchableOpacity>
                        </View>
                        
                        <TextInput
                          style={styles.postTitleInput}
                          placeholder={i18n.t('businessScreen.postTitlePlaceholder')}
                          value={newPostData.title}
                          onChangeText={(text) => {
                            if (isMounted.current) {
                              setNewPostData(prev => ({ ...prev, title: text }));
                            }
                          }}
                          placeholderTextColor={COLORS.neutral[400]}
                        />
                        
                        <TextInput
                          style={styles.postContentInput}
                          placeholder={i18n.t('businessScreen.postContentPlaceholder')}
                          value={newPostData.content}
                          onChangeText={(text) => {
                            if (isMounted.current) {
                              setNewPostData(prev => ({ ...prev, content: text }));
                            }
                          }}
                          placeholderTextColor={COLORS.neutral[400]}
                          multiline
                          numberOfLines={4}
                          textAlignVertical="top"
                        />
                        
                        <View style={styles.postFormActions}>
                          <Button
                            title={i18n.t('businessScreen.cancel')}
                            onPress={() => {
                              if (isMounted.current) {
                                setShowCreatePost(false);
                              }
                            }}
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
                    <Megaphone size={48} color={COLORS.neutral[600]} />
                    <Text style={styles.emptyStateTitle}>{i18n.t('homeScreen.noPosts')}</Text>
                    <Text style={styles.emptyStateDescription}>
                      {i18n.t('businessScreen.noUpdates')}
                    </Text>
                  </View>
                )}
              </>
            )}

            {activeTab === 'products' && (
              <>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.categories}
                >
                  {categoryIds.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.categoryItem,
                        selectedCategory === cat && styles.categoryItemActive,
                      ]}
                      onPress={() => setSelectedCategory(cat)}
                    >
                      <Text
                        style={[
                          styles.categoryText,
                          selectedCategory === cat && styles.categoryTextActive,
                        ]}
                      >
                        {cat === 'All'
                          ? i18n.t('messagesScreen.filterAll')
                          : categories.find((c) => c.id === cat)?.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <ProductList
                  products={filteredProducts}
                  loading={productsLoading}
                  onProductPress={(p) => setSelectedProduct(p)}
                />
              </>
            )}

            {activeTab === 'reviews' && (
              <View style={styles.emptyState}>
                <Star size={48} color={COLORS.neutral[600]} />
                <Text style={styles.emptyStateTitle}>{i18n.t('businessScreen.noReviews')}</Text>
                <Text style={styles.emptyStateDescription}>
                  {i18n.t('businessScreen.beFirstReview')}
                </Text>
                <Button
                  title={i18n.t('businessScreen.writeReview')}
                  onPress={() => {}}
                  variant="outline"
                  style={styles.emptyStateButton}
                />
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
          </FrostedCard>
        </ScrollView>
        <Modal
          visible={!!selectedProduct}
          animationType="slide"
          onRequestClose={() => setSelectedProduct(null)}
        >
          {selectedProduct && (
            <View style={styles.productModal}>
              <ScrollView showsVerticalScrollIndicator={false}>
                {selectedProduct.images && selectedProduct.images.length > 0 && (
                  <Image source={{ uri: selectedProduct.images[0] }} style={styles.productModalImage} />
                )}
                <View style={styles.productModalInfo}>
                  <Text style={styles.productModalName}>{selectedProduct.name}</Text>
                  <Text style={styles.productModalPrice}>${selectedProduct.price.toFixed(2)}</Text>
                  <Text style={styles.productModalDescription}>{selectedProduct.description}</Text>
                </View>
                <Button title="Close" onPress={() => setSelectedProduct(null)} />
              </ScrollView>
            </View>
          )}
        </Modal>
        <ChatWidget usernames={chatUsernames} />
        <EditBusinessImagesModal
          visible={showEditImages}
          onClose={() => setShowEditImages(false)}
          businessId={id as string}
          currentLogo={business.logo}
          currentBanner={business.banner}
          onSaved={() => {
            // refresh data after update
            if (business) {
              refresh();
            }
          }}
        />
        {business.operatingHours && (
          <Modal
            visible={showHoursModal}
            transparent
            animationType="slide"
            onRequestClose={() => setShowHoursModal(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Operating Hours</Text>
                {Object.entries(business.operatingHours).map(([day, hours]) => (
                  <Text key={day} style={styles.modalText}>
                    {day}: {hours.isOpen ? `${hours.open} - ${hours.close}` : 'Closed'}
                  </Text>
                ))}
                <Button title="Close" onPress={() => setShowHoursModal(false)} />
              </View>
            </View>
          </Modal>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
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
    color: COLORS.neutral[50],
    flex: 1,
    textAlign: 'center',
  },
  shareButton: {
    padding: SPACING.sm,
  },
  headerSpacer: {
    width: 40,
  },
  headerCard: {
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  scrollContent: {
    paddingBottom: SPACING.xxl,
  },
  storiesCard: {
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[50],
  },
  businessInfo: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.lg,
  },
  businessName: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[50],
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  categoryBadge: {
    backgroundColor: COLORS.primary[900],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  categoryText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[400],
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
    color: COLORS.neutral[50],
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.neutral[800],
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[50],
    marginTop: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[50],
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
    color: COLORS.neutral[50],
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
    color: COLORS.neutral[600],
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
    color: COLORS.neutral[500],
  },
  hoursText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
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
    marginRight: SPACING.sm,
  },
  catalogButton: {
    flex: 1,
  },
  glassyButton: {
    backgroundColor: COLORS.neutral[800] + '55',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: BORDER_RADIUS.full,
    ...SHADOWS.sm,
  },
  tabsCard: {
    margin: SPACING.md,
  },
  tabsContainer: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: COLORS.neutral[800] + '55',
    borderRadius: BORDER_RADIUS.full,
    padding: SPACING.xs,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.full,
  },
  activeTab: {
    backgroundColor: COLORS.neutral[800],
  },
  tabText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[50],
  },
  activeTabText: {
    color: COLORS.neutral[900],
  },
  tabContent: {
    paddingBottom: SPACING.xxl,
  },
  createPostContainer: {
    backgroundColor: COLORS.neutral[100],
    padding: SPACING.md,
    margin: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[800],
  },
  createPostButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary[900],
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
    backgroundColor: COLORS.neutral[800],
  },
  postTypeSelected: {
    backgroundColor: COLORS.primary[900],
  },
  postTypeText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[500],
    marginLeft: SPACING.xs,
  },
  postTitleInput: {
    borderWidth: 1,
    borderColor: COLORS.neutral[700],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[400],
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.neutral[800],
  },
  postContentInput: {
    borderWidth: 1,
    borderColor: COLORS.neutral[700],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    height: 120,
    textAlignVertical: 'top',
    marginBottom: SPACING.md,
    backgroundColor: COLORS.neutral[800],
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
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[800],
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
    backgroundColor: COLORS.primary[900],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  postType: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[400],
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
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  postContent: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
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
    borderTopColor: COLORS.neutral[800],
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
    color: COLORS.neutral[500],
    marginLeft: SPACING.xs,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.neutral[100],
    margin: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.neutral[800],
  },
  emptyStateTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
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
    backgroundColor: COLORS.neutral[100],
    padding: SPACING.lg,
    margin: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.neutral[800],
  },
  aboutTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
  },
  aboutDescription: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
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
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tag: {
    backgroundColor: COLORS.neutral[800],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[700],
  },
  tagText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  businessDetails: {
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[800],
    paddingTop: SPACING.md,
  },
  businessDetailTitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  businessDetailText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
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
  infoButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: SPACING.md,
  },
  infoButton: {
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.neutral[800] + '55',
    ...SHADOWS.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.neutral[100],
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    width: '80%',
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  modalText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  banner: {
    width: '100%',
    height: 160,
  },
  productModal: {
    flex: 1,
    backgroundColor: COLORS.neutral[100],
  },
  productModalImage: {
    width: '100%',
    height: 300,
  },
  productModalInfo: {
    padding: SPACING.lg,
  },
  productModalName: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  productModalPrice: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[500],
    marginBottom: SPACING.md,
  },
  productModalDescription: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginBottom: SPACING.lg,
  },
  categories: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  categoryItem: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[700],
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  categoryItemActive: {
    backgroundColor: COLORS.primary[500],
    borderColor: COLORS.primary[500],
  },
  categoryText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[500],
  },
  categoryTextActive: {
    color: COLORS.white,
  },
});
