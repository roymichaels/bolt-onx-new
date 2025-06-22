import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Dimensions,
  ViewStyle,
  TextStyle,
  Alert,
  ScrollView,
} from 'react-native';
import i18n from '@/i18n';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ShoppingBag,
  Users,
  Star,
  ChevronDown,
  Package,
  Megaphone,
  MessageCircle,
} from 'lucide-react-native';
import BusinessList from '@/components/organisms/BusinessList/BusinessList';
import {
  COLORS,
  SPACING,
  FONT_SIZES,
  BORDER_RADIUS,
  SHADOWS,
} from '@/utils/constants';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useUserBusinesses } from '@/hooks/useBusiness';
import CreateBusinessModal from '@/components/organisms/CreateBusinessModal/CreateBusinessModal';
import CreateProductModal from '@/components/organisms/CreateProductModal';
import CreateBusinessPostModal from '@/components/organisms/CreateBusinessPostModal';
import EditBusinessImagesModal from '@/components/ui/EditBusinessImagesModal';
import EditBusinessBrandingModal from '@/components/ui/EditBusinessBrandingModal';
import { Business, BusinessProduct, BusinessPost } from '@/types/business';
import { formatTimeAgo } from '@/utils/helpers';
import Button from '@/components/ui/Button';
import { BusinessService } from '@/services/business/BusinessService';

const { width } = Dimensions.get('window');
const isSmallScreen = width < 768;

const VendorDashboard = () => {
  const { currentUser } = useGlobalState();
  const { userBusinesses, loading, createBusiness, refresh } =
    useUserBusinesses();
  const [selectedBusiness, setSelectedBusiness] = useState<any>(null);
  const [showCreateBusinessModal, setShowCreateBusinessModal] = useState(false);
  const [showCreateProductModal, setShowCreateProductModal] = useState(false);
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [showEditImages, setShowEditImages] = useState(false);
  const [showEditBranding, setShowEditBranding] = useState(false);
  const [showBusinessDropdown, setShowBusinessDropdown] = useState(false);
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalPosts: 0,
    totalFollowers: 0,
    totalReviews: 0,
    averageRating: 0,
  });

  const handleCreateBusiness = async (businessData: Partial<Business>) => {
    if (!currentUser) return;

    try {
      const newBiz = await createBusiness(businessData);
      if (newBiz) {
        // Refresh the list to ensure the new business appears immediately
        await refresh();
        setSelectedBusiness(newBiz);
        loadBusinessStats(newBiz.id);
      }
      setShowCreateBusinessModal(false);
      Alert.alert(
        i18n.t('general.success'),
        i18n.t('homeScreen.vendorCreated')
      );
    } catch (error: any) {
      Alert.alert(
        i18n.t('general.error'),
        error.message || i18n.t('homeScreen.vendorCreateFailed')
      );
    }
  };

  const handleCreateProduct = async (productData: Partial<BusinessProduct>) => {
    if (!selectedBusiness) return;

    try {
      await BusinessService.createBusinessProduct({
        ...productData,
        businessId: selectedBusiness.id,
        businessSlug: selectedBusiness.slug,
      });
      await loadBusinessStats(selectedBusiness.id);
      setShowCreateProductModal(false);
      Alert.alert(
        i18n.t('general.success'),
        i18n.t('vendorDashboard.productAdded')
      );
    } catch (err: any) {
      Alert.alert(
        i18n.t('general.error'),
        err.message || i18n.t('vendorDashboard.productAddFailed')
      );
    }
  };

  const handleCreatePost = async (postData: Partial<BusinessPost>) => {
    if (!selectedBusiness) return;
    try {
      await BusinessService.createBusinessPost({
        ...postData,
        businessId: selectedBusiness.id,
      });
      await loadBusinessStats(selectedBusiness.id);
      setShowCreatePostModal(false);
      Alert.alert(
        i18n.t('general.success'),
        i18n.t('vendorDashboard.postCreated')
      );
    } catch (err: any) {
      Alert.alert(
        i18n.t('general.error'),
        err.message || i18n.t('vendorDashboard.postCreateFailed')
      );
    }
  };

  const handleDeleteBusiness = () => {
    if (!selectedBusiness) return;
    Alert.alert(
      i18n.t('general.delete'),
      i18n.t('vendorDashboard.deleteConfirm'),
      [
        { text: i18n.t('general.cancel'), style: 'cancel' },
        {
          text: i18n.t('general.delete'),
          style: 'destructive',
          onPress: async () => {
            await BusinessService.deleteBusiness(selectedBusiness.id);
            setSelectedBusiness(null);
            setShowBusinessDropdown(false);
            await refresh();
          },
        },
      ]
    );
  };

  const handlePreviewBusiness = () => {
    if (!selectedBusiness) return;
    router.push({
      pathname: '/[username]',
      params: { username: selectedBusiness.id },
    });
  };

  const handleImagesSaved = async () => {
    if (!selectedBusiness) return;
    await refresh();
    await loadBusinessStats(selectedBusiness.id);
  };

  useEffect(() => {
    if (userBusinesses.length === 0) return;

    const firstBiz = userBusinesses[0];
    if (!selectedBusiness || selectedBusiness.id !== firstBiz.id) {
      setSelectedBusiness(firstBiz);
      loadBusinessStats(firstBiz.id);
    }
  }, [userBusinesses]);

  useEffect(() => {
    if (!selectedBusiness) return;
    const off = BusinessService.onBusinessUpdate(selectedBusiness.id, (biz) => {
      setSelectedBusiness((prev) => ({ ...(prev || biz), ...biz }));
      setStats({
        totalProducts: biz.productsCount || 0,
        totalPosts: biz.postsCount || 0,
        totalFollowers: biz.followersCount || 0,
        totalReviews: biz.reviewsCount || 0,
        averageRating: biz.averageRating || 0,
      });
    });
    return off;
  }, [selectedBusiness?.id]);

  const loadBusinessStats = async (businessId: string) => {
    try {
      const [biz, products, posts] = await Promise.all([
        BusinessService.getBusiness(businessId),
        BusinessService.getBusinessProducts(businessId),
        BusinessService.getBusinessPosts(businessId),
      ]);

      if (biz) {
        setStats({
          totalProducts: products.length,
          totalPosts: posts.length,
          totalFollowers: biz.followersCount,
          totalReviews: biz.reviewsCount,
          averageRating: biz.averageRating,
        });
      }
    } catch (err) {
      console.error('VendorDashboard: Error loading stats', err);
    }
  };

  const handleSelectBusiness = (biz: Business) => {
    setSelectedBusiness(biz);
    loadBusinessStats(biz.id);
  };

  const renderBusinessSelector = () => (
    <View style={styles.businessSelector}>
      <Text style={styles.businessSelectorLabel}>Select Business:</Text>
      <TouchableOpacity
        style={styles.businessDropdown}
        onPress={() => setShowBusinessDropdown((p) => !p)}
      >
        <Text style={styles.businessName}>
          {selectedBusiness?.name || 'No business selected'}
        </Text>
        <ChevronDown size={16} color={COLORS.neutral[300]} />
      </TouchableOpacity>
      {showBusinessDropdown && (
        <View style={styles.businessDropdownMenu}>
          {userBusinesses.map((biz) => (
            <TouchableOpacity
              key={biz.id}
              style={styles.businessOption}
              onPress={() => {
                setShowBusinessDropdown(false);
                handleSelectBusiness(biz);
              }}
            >
              <Text style={styles.businessOptionText}>{biz.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  if (!selectedBusiness && userBusinesses.length === 0) {
    return (
      <>
        <View style={styles.emptyContainer}>
          <ShoppingBag size={48} color={COLORS.neutral[300]} />
          <Text style={styles.emptyTitle}>No Business Found</Text>
          <Text style={styles.emptyText}>
            You don&apos;t have any vendor profiles yet. Create one to access
            your vendor dashboard.
          </Text>
          <Button
            title={i18n.t('vendorDashboard.createVendorProfile')}
            variant="primary"
            onPress={() => setShowCreateBusinessModal(true)}
            style={styles.createButton}
          />
        </View>
        <CreateBusinessModal
          visible={showCreateBusinessModal}
          onClose={() => setShowCreateBusinessModal(false)}
          onCreateBusiness={handleCreateBusiness}
        />
      </>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Vendor Dashboard</Text>
          <Text style={styles.subtitle}>
            Manage your business and track performance
          </Text>
          <Text style={styles.roleText}>
            Role: {currentUser?.role || 'vendor_role'}
          </Text>
        </View>

        {userBusinesses.length > 0 && (
          <BusinessList
            businesses={userBusinesses}
            loading={loading}
            onBusinessPress={handleSelectBusiness}
            onFollowPress={() => {}}
            title={i18n.t('vendorDashboard.yourBusinesses')}
          />
        )}

        {userBusinesses.length > 1 && renderBusinessSelector()}

        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statTitle}>Products</Text>
            <Text style={styles.statValue}>{stats.totalProducts}</Text>
            <View style={styles.statIcon}>
              <Package size={24} color={COLORS.primary[500]} />
            </View>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statTitle}>Posts</Text>
            <Text style={styles.statValue}>{stats.totalPosts}</Text>
            <View style={styles.statIcon}>
              <Megaphone size={24} color={COLORS.primary[500]} />
            </View>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statTitle}>Followers</Text>
            <Text style={styles.statValue}>{stats.totalFollowers}</Text>
            <View style={styles.statIcon}>
              <Users size={24} color={COLORS.secondary[500]} />
            </View>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statTitle}>Reviews</Text>
            <Text style={styles.statValue}>{stats.totalReviews}</Text>
            <View style={styles.statIcon}>
              <MessageCircle size={24} color={COLORS.primary[500]} />
            </View>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statTitle}>Rating</Text>
            <Text style={styles.statValue}>
              {stats.averageRating.toFixed(1)}
            </Text>
            <View style={styles.statIcon}>
              <Star size={24} color={COLORS.warning} />
            </View>
          </View>
        </View>

        <View style={styles.actions}>
          <Button
            title={i18n.t('vendorDashboard.addProduct')}
            onPress={() => setShowCreateProductModal(true)}
            style={styles.actionButton}
          />
          <Button
            title={i18n.t('vendorDashboard.addPost')}
            onPress={() => setShowCreatePostModal(true)}
            style={styles.actionButton}
          />
          <Button
            title={i18n.t('vendorDashboard.editImages')}
            onPress={() => setShowEditImages(true)}
            variant="outline"
            style={styles.actionButton}
          />
          <Button
            title={i18n.t('vendorDashboard.editBranding')}
            onPress={() => setShowEditBranding(true)}
            variant="outline"
            style={styles.actionButton}
          />
          <Button
            title={i18n.t('vendorDashboard.previewPage')}
            onPress={handlePreviewBusiness}
            variant="outline"
            style={styles.actionButton}
          />
          <Button
            title={i18n.t('vendorDashboard.deleteBusiness')}
            onPress={handleDeleteBusiness}
            variant="outline"
            style={styles.actionButton}
          />
        </View>
      </ScrollView>
      <CreateBusinessModal
        visible={showCreateBusinessModal}
        onClose={() => setShowCreateBusinessModal(false)}
        onCreateBusiness={handleCreateBusiness}
      />
      <CreateProductModal
        visible={showCreateProductModal}
        businessId={selectedBusiness?.id}
        onClose={() => setShowCreateProductModal(false)}
        onCreateProduct={handleCreateProduct}
      />
      <CreateBusinessPostModal
        visible={showCreatePostModal}
        onClose={() => setShowCreatePostModal(false)}
        onCreatePost={handleCreatePost}
      />
      <EditBusinessImagesModal
        visible={showEditImages}
        onClose={() => setShowEditImages(false)}
        businessId={selectedBusiness?.id}
        currentLogo={selectedBusiness?.logo}
        currentBanner={selectedBusiness?.banner}
        onSaved={handleImagesSaved}
      />
      <EditBusinessBrandingModal
        visible={showEditBranding}
        onClose={() => setShowEditBranding(false)}
        businessId={selectedBusiness?.id}
        currentPrimary={selectedBusiness?.primaryColor}
        currentSecondary={selectedBusiness?.secondaryColor}
        currentTheme={selectedBusiness?.themeColor}
        onSaved={refresh}
      />
    </SafeAreaView>
  );
};

interface VendorDashboardStyles {
  container: ViewStyle;
  header: ViewStyle;
  title: TextStyle;
  subtitle: TextStyle;
  roleText: TextStyle;
  businessSelector: ViewStyle;
  businessSelectorLabel: TextStyle;
  businessDropdown: ViewStyle;
  businessName: TextStyle;
  businessDropdownMenu: ViewStyle;
  statsContainer: ViewStyle;
  statCard: ViewStyle;
  statTitle: TextStyle;
  statValue: TextStyle;
  statIcon: ViewStyle;
  section: ViewStyle;
  sectionHeader: ViewStyle;
  sectionTitle: TextStyle;
  sectionAction: TextStyle;
  orderItem: ViewStyle;
  orderHeader: ViewStyle;
  orderStatus: ViewStyle;
  orderStatusText: TextStyle;
  orderTime: TextStyle;
  orderDetails: ViewStyle;
  orderInfo: ViewStyle;
  orderCustomer: TextStyle;
  orderItems: TextStyle;
  orderAmount: TextStyle;
  orderActions: ViewStyle;
  orderButton: ViewStyle;
  emptyContainer: ViewStyle;
  emptyTitle: TextStyle;
  emptyText: TextStyle;
  createButton: ViewStyle;
  actions: ViewStyle;
  actionButton: ViewStyle;
  scrollContent: ViewStyle;
  businessOption: ViewStyle;
  businessOptionText: TextStyle;
  statsContainer: ViewStyle;
  statCard: ViewStyle;
  statHeader: ViewStyle;
  statTitle: TextStyle;
  statValue: TextStyle;
  statFooter: ViewStyle;
  statTrend: TextStyle;
  productSection: ViewStyle;
  sectionHeader: ViewStyle;
  sectionTitle: TextStyle;
  sectionAction: TextStyle;
  productItem: ViewStyle;
  productInfo: ViewStyle;
  productName: TextStyle;
  productPrice: TextStyle;
  orderSection: ViewStyle;
  orderItem: ViewStyle;
  orderInfo: ViewStyle;
  orderNumber: TextStyle;
  orderDate: TextStyle;
  emptyState: ViewStyle;
  emptyStateText: TextStyle;
}

const styles = StyleSheet.create<VendorDashboardStyles>({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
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
  roleText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[600],
    marginTop: SPACING.xs,
  },
  businessSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  businessSelectorLabel: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginRight: SPACING.sm,
  },
  businessDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    ...SHADOWS.sm,
  },
  businessDropdownMenu: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.xs,
    ...SHADOWS.sm,
  },
  businessName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    marginRight: SPACING.sm,
  },
  businessOption: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  businessOptionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[600],
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: SPACING.lg,
  },
  statCard: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginRight: SPACING.md,
    marginBottom: SPACING.md,
    width:
      Platform.OS === 'web'
        ? isSmallScreen
          ? '100%'
          : width < 1024
          ? '48%'
          : '31%'
        : '100%',
    ...SHADOWS.sm,
    position: 'relative',
  },
  statTitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[300],
    marginBottom: SPACING.xs,
  },
  statValue: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  statIcon: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    opacity: 0.8,
  },
  section: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  sectionAction: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
  },
  orderItem: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
    paddingVertical: SPACING.sm,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  orderStatus: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  orderStatusText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
  },
  orderTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  orderInfo: {
    flex: 1,
  },
  orderCustomer: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  orderItems: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  orderAmount: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  orderActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  orderButton: {
    minWidth: 120,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  createButton: {
    minWidth: 200,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  actionButton: {
    flex: 1,
    marginHorizontal: SPACING.xs,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  emptyState: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginTop: SPACING.sm,
  },
});

export default VendorDashboard;
