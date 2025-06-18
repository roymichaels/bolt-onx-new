import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Platform, Dimensions, ViewStyle, TextStyle, Alert } from 'react-native';
import { ShoppingBag, DollarSign, Users, Star, ChevronRight, Package, Clock } from 'lucide-react-native';
import BusinessList from '@/components/organisms/BusinessList/BusinessList';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useUserBusinesses } from '@/hooks/useBusiness';
import CreateBusinessModal from '@/components/organisms/CreateBusinessModal/CreateBusinessModal';
import { Business } from '@/types/business';
import { formatTimeAgo } from '@/utils/helpers';
import Button from '@/components/ui/Button';

const { width } = Dimensions.get('window');
const isSmallScreen = width < 768;

const VendorDashboard = () => {
  const { currentUser } = useGlobalState();
  const { userBusinesses, loading, createBusiness, refresh } = useUserBusinesses();
  const [selectedBusiness, setSelectedBusiness] = useState<any>(null);
  const [showCreateBusinessModal, setShowCreateBusinessModal] = useState(false);
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    totalCustomers: 0,
    averageRating: 0,
  });
  interface Order {
    id: string;
    customerName: string;
    amount: number;
    status: string;
    createdAt: string;
    items: number;
  }

  const [recentOrders, setRecentOrders] = useState<Order[]>([]);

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
      Alert.alert('Success', 'Vendor profile created successfully!');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create vendor profile');
    }
  };

  useEffect(() => {
    if (userBusinesses.length > 0) {
      setSelectedBusiness(userBusinesses[0]);
      loadBusinessStats(userBusinesses[0].id);
    }
  }, [userBusinesses]);

  const loadBusinessStats = (businessId: string) => {
    // In a real app, this would fetch actual stats from a service
    setStats({
      totalProducts: Math.floor(Math.random() * 50) + 10,
      totalOrders: Math.floor(Math.random() * 100) + 20,
      totalRevenue: Math.floor(Math.random() * 10000) + 1000,
      totalCustomers: Math.floor(Math.random() * 200) + 50,
      averageRating: (Math.random() * 2) + 3, // 3-5 rating
    });

    // Generate mock recent orders
    const mockOrders: Order[] = [];
    for (let index = 0; index < 5; index++) {
      mockOrders.push({
        id: `order_${index + 1}`,
        customerName: `Customer ${index + 1}`,
        amount: Math.floor(Math.random() * 200) + 50,
        status: ['pending', 'processing', 'completed'][Math.floor(Math.random() * 3)],
        createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        items: Math.floor(Math.random() * 5) + 1,
      });
    }

    setRecentOrders(mockOrders);
  };

  const handleSelectBusiness = (biz: Business) => {
    setSelectedBusiness(biz);
    loadBusinessStats(biz.id);
  };

  const renderBusinessSelector = () => (
    <View style={styles.businessSelector}>
      <Text style={styles.businessSelectorLabel}>Select Business:</Text>
      <View style={styles.businessDropdown}>
        <Text style={styles.businessName}>
          {selectedBusiness?.name || 'No business selected'}
        </Text>
        <ChevronRight size={16} color={COLORS.neutral[300]} />
      </View>
    </View>
  );

  const renderOrderItem = ({ item }: { item: Order }) => (
    <View style={styles.orderItem}>
      <View style={styles.orderHeader}>
        <View style={[
          styles.orderStatus, 
          { 
            backgroundColor: 
              item.status === 'completed' ? COLORS.success + '20' : 
              item.status === 'processing' ? COLORS.warning + '20' : 
              COLORS.primary[500] + '20'
          }
        ]}>
          <Text style={[
            styles.orderStatusText,
            { 
              color: 
                item.status === 'completed' ? COLORS.success : 
                item.status === 'processing' ? COLORS.warning : 
                COLORS.primary[500]
            }
          ]}>
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Text>
        </View>
        <Text style={styles.orderTime}>{formatTimeAgo(item.createdAt)}</Text>
      </View>
      
      <View style={styles.orderDetails}>
        <View style={styles.orderInfo}>
          <Text style={styles.orderCustomer}>{item.customerName}</Text>
          <Text style={styles.orderItems}>{item.items} {item.items === 1 ? 'item' : 'items'}</Text>
        </View>
        <Text style={styles.orderAmount}>${item.amount.toFixed(2)}</Text>
      </View>
      
      <View style={styles.orderActions}>
        <Button
          title="View Details"
          variant="outline"
          size="sm"
          onPress={() => {}}
          style={styles.orderButton}
        />
      </View>
    </View>
  );

  if (!selectedBusiness && userBusinesses.length === 0) {
    return (
      <>
        <View style={styles.emptyContainer}>
          <ShoppingBag size={48} color={COLORS.neutral[300]} />
          <Text style={styles.emptyTitle}>No Business Found</Text>
          <Text style={styles.emptyText}>
            You don't have any vendor profiles yet. Create one to access your vendor dashboard.
          </Text>
          <Button
            title="Create Vendor Profile"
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
    <>
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Vendor Dashboard</Text>
        <Text style={styles.subtitle}>Manage your business and track performance</Text>
        <Text style={styles.roleText}>Role: {currentUser?.role || 'vendor_role'}</Text>
      </View>

      {userBusinesses.length > 0 && (
        <BusinessList
          businesses={userBusinesses}
          loading={loading}
          onBusinessPress={handleSelectBusiness}
          onFollowPress={() => {}}
          title="Your Businesses"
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
          <Text style={styles.statTitle}>Orders</Text>
          <Text style={styles.statValue}>{stats.totalOrders}</Text>
          <View style={styles.statIcon}>
            <ShoppingBag size={24} color={COLORS.success} />
          </View>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statTitle}>Revenue</Text>
          <Text style={styles.statValue}>${stats.totalRevenue.toLocaleString()}</Text>
          <View style={styles.statIcon}>
            <DollarSign size={24} color={COLORS.primary[500]} />
          </View>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statTitle}>Customers</Text>
          <Text style={styles.statValue}>{stats.totalCustomers}</Text>
          <View style={styles.statIcon}>
            <Users size={24} color={COLORS.secondary[500]} />
          </View>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statTitle}>Rating</Text>
          <Text style={styles.statValue}>{stats.averageRating.toFixed(1)}</Text>
          <View style={styles.statIcon}>
            <Star size={24} color={COLORS.warning} />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Orders</Text>
          <TouchableOpacity>
            <Text style={styles.sectionAction}>View All</Text>
          </TouchableOpacity>
        </View>
        
        {recentOrders.length > 0 ? (
          <FlatList
            data={recentOrders}
            renderItem={renderOrderItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
          />
        ) : (
          <View style={styles.emptyState}>
            <Clock size={24} color={COLORS.neutral[300]} />
            <Text style={styles.emptyStateText}>No recent orders</Text>
          </View>
        )}
      </View>
    </View>
    <CreateBusinessModal
      visible={showCreateBusinessModal}
      onClose={() => setShowCreateBusinessModal(false)}
      onCreateBusiness={handleCreateBusiness}
    />
    </>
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
  businessName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    marginRight: SPACING.sm,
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
    width: Platform.OS === 'web'
      ? (isSmallScreen ? '100%' : width < 1024 ? '48%' : '31%')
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
