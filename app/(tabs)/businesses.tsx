import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Building, Plus, Search, X } from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useBusinesses, useUserBusinesses } from '@/hooks/useBusiness';
import BusinessList from '@/components/organisms/BusinessList/BusinessList';
import CreateBusinessModal from '@/components/organisms/CreateBusinessModal/CreateBusinessModal';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { Business } from '@/types/business';

export default function BusinessesScreen() {
  const { currentUser } = useGlobalState();
  const { businesses, loading, searchBusinesses } = useBusinesses();
  const { userBusinesses, loading: userBusinessesLoading, createBusiness } = useUserBusinesses();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [followingBusinessIds, setFollowingBusinessIds] = useState<string[]>([]);
  const [userRole, setUserRole] = useState<string>('user');
  const [canCreateBusiness, setCanCreateBusiness] = useState(false);

  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadUserRole();
    }
  }, [currentUser]);

  useEffect(() => {
    // Check if user can create a business based on role
    setCanCreateBusiness(
      userRole === 'vendor_role' || 
      userRole === 'superadmin' || 
      userRole === 'internal_admin' ||
      userRole.includes('vendor') ||
      userRole.includes('admin')
    );
  }, [userRole]);

  const checkAuthAndLoadData = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
  };

  const loadUserRole = async () => {
    try {
      const role = await AuthService.getUserRole();
      setUserRole(role);
      console.log('Businesses: User role loaded:', role);
    } catch (error) {
      console.error('Businesses: Error loading user role:', error);
    }
  };

  const handleBusinessPress = (business: Business) => {
    router.push({
      pathname: '/business/[id]',
      params: { id: business.id }
    });
  };

  const handleFollowPress = (business: Business) => {
    // Toggle following status locally for immediate feedback
    if (followingBusinessIds.includes(business.id)) {
      setFollowingBusinessIds(prev => prev.filter(id => id !== business.id));
    } else {
      setFollowingBusinessIds(prev => [...prev, business.id]);
    }
    
    // TODO: Implement actual follow/unfollow logic with the BusinessService
  };

  const handleCreateBusiness = async (businessData: Partial<Business>) => {
    if (!currentUser) return;
    
    try {
      await createBusiness(businessData);
    } catch (error) {
      console.error('Error creating business:', error);
      throw error;
    }
  };

  const toggleSearch = () => {
    setShowSearch(!showSearch);
    if (showSearch) {
      setSearchQuery('');
    }
  };

  const filteredBusinesses = searchQuery.trim() 
    ? searchBusinesses(searchQuery)
    : businesses;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Businesses</Text>
          <Text style={styles.headerSubtitle}>
            {showSearch ? 'Search for businesses' : 'Discover and connect with businesses'}
          </Text>
        </View>
        <View style={styles.headerActions}>
          {canCreateBusiness && (
            <TouchableOpacity 
              style={styles.actionButton} 
              onPress={() => setShowCreateModal(true)} 
              activeOpacity={0.7}
            >
              <Plus size={24} color={COLORS.primary[500]} />
            </TouchableOpacity>
          )}
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={toggleSearch} 
            activeOpacity={0.7}
          >
            {showSearch ? (
              <X size={24} color={COLORS.neutral[600]} />
            ) : (
              <Search size={24} color={COLORS.neutral[600]} />
            )}
          </TouchableOpacity>
        </View>
      </View>
      
      {showSearch && (
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search businesses..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={COLORS.neutral[400]}
            autoFocus
          />
        </View>
      )}

      {/* My Businesses Section */}
      {userBusinesses.length > 0 && !showSearch && (
        <View style={styles.myBusinessesSection}>
          <Text style={styles.sectionTitle}>My Businesses</Text>
          <View style={styles.myBusinessesList}>
            {userBusinesses.map((business) => (
              <TouchableOpacity 
                key={business.id} 
                style={styles.myBusinessCard}
                onPress={() => handleBusinessPress(business)}
              >
                <View style={styles.myBusinessLogo}>
                  {business.logo ? (
                    <View style={styles.logoImage} />
                  ) : (
                    <Building size={20} color={COLORS.primary[500]} />
                  )}
                </View>
                <Text style={styles.myBusinessName} numberOfLines={1}>
                  {business.name}
                </Text>
              </TouchableOpacity>
            ))}
            {canCreateBusiness && (
              <TouchableOpacity 
                style={styles.addBusinessCard}
                onPress={() => setShowCreateModal(true)}
              >
                <View style={styles.addBusinessIcon}>
                  <Plus size={20} color={COLORS.primary[500]} />
                </View>
                <Text style={styles.addBusinessText}>Add New</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Create Business CTA for users with vendor role */}
      {userBusinesses.length === 0 && canCreateBusiness && !showSearch && (
        <View style={styles.createBusinessCTA}>
          <Building size={48} color={COLORS.primary[500]} />
          <Text style={styles.createBusinessTitle}>Create Your Business</Text>
          <Text style={styles.createBusinessDescription}>
            Set up your business profile and start connecting with customers.
          </Text>
          <Button
            title="Create Business"
            onPress={() => setShowCreateModal(true)}
            variant="primary"
            style={styles.createBusinessButton}
          />
        </View>
      )}

      {/* All Businesses */}
      <View style={styles.allBusinessesSection}>
        {!showSearch && (
          <Text style={styles.sectionTitle}>
            {searchQuery ? 'Search Results' : 'Discover Businesses'}
          </Text>
        )}
        <BusinessList
          businesses={filteredBusinesses}
          loading={loading}
          onBusinessPress={handleBusinessPress}
          onFollowPress={handleFollowPress}
          followingBusinessIds={followingBusinessIds}
          emptyTitle={searchQuery ? 'No results found' : 'No businesses yet'}
          emptyDescription={
            searchQuery 
              ? 'Try a different search term' 
              : 'Check back later for new businesses to discover!'
          }
        />
      </View>

      {/* Create Business Modal */}
      <CreateBusinessModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreateBusiness={handleCreateBusiness}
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: SPACING.sm,
    marginLeft: SPACING.xs,
  },
  searchContainer: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  searchInput: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
  },
  myBusinessesSection: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.sm,
  },
  myBusinessesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: SPACING.md,
  },
  myBusinessCard: {
    width: 100,
    alignItems: 'center',
    marginRight: SPACING.md,
    marginBottom: SPACING.md,
  },
  myBusinessLogo: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  logoImage: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary[100],
  },
  myBusinessName: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[800],
    textAlign: 'center',
  },
  addBusinessCard: {
    width: 100,
    alignItems: 'center',
    marginRight: SPACING.md,
    marginBottom: SPACING.md,
  },
  addBusinessIcon: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary[50],
    borderWidth: 2,
    borderColor: COLORS.primary[100],
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  addBusinessText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    textAlign: 'center',
  },
  createBusinessCTA: {
    backgroundColor: COLORS.white,
    margin: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
  },
  createBusinessTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  createBusinessDescription: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  createBusinessButton: {
    minWidth: 200,
  },
  allBusinessesSection: {
    flex: 1,
  },
});