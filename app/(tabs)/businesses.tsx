import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Building, Plus, Search, X, Cannabis, Pill } from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useBusinesses, useUserBusinesses } from '@/hooks/useBusiness';
import BusinessList from '@/components/organisms/BusinessList/BusinessList';
import CreateBusinessModal from '@/components/organisms/CreateBusinessModal/CreateBusinessModal';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { Business } from '@/types/business';
import TopBar from '@/components/ui/TopBar';

export default function BusinessesScreen() {
  const isMounted = useRef(true);
  const { currentUser } = useGlobalState();
  const { businesses, loading, searchBusinesses } = useBusinesses();
  const { userBusinesses, loading: userBusinessesLoading, createBusiness } = useUserBusinesses();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [followingBusinessIds, setFollowingBusinessIds] = useState<string[]>([]);
  const [userRole, setUserRole] = useState<string>('user');
  const [canCreateBusiness, setCanCreateBusiness] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const categories = [
    { id: 'cannabis', name: 'Cannabis', icon: Cannabis },
    { id: 'psychedelics', name: 'Psychedelics', icon: Pill },
    { id: 'accessories', name: 'Accessories', icon: Building },
    { id: 'wellness', name: 'Wellness', icon: Building },
  ];

  useEffect(() => {
    checkAuthAndLoadData();

    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (currentUser && isMounted.current) {
      loadUserRole();
    }
  }, [currentUser]);

  useEffect(() => {
    // Check if user can create a business based on role
    if (isMounted.current) {
      setCanCreateBusiness(
        userRole === 'vendor_role' || 
        userRole === 'superadmin' || 
        userRole === 'internal_admin' ||
        userRole.includes('vendor') ||
        userRole.includes('admin')
      );
    }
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
      if (isMounted.current) {
        setUserRole(role);
        console.log('Businesses: User role loaded:', role);
      }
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
    if (!isMounted.current) return;
    
    // Toggle following status locally for immediate feedback
    if (followingBusinessIds.includes(business.id)) {
      setFollowingBusinessIds(prev => prev.filter(id => id !== business.id));
    } else {
      setFollowingBusinessIds(prev => [...prev, business.id]);
    }
    
    // TODO: Implement actual follow/unfollow logic with the BusinessService
  };

  const handleCreateBusiness = async (businessData: Partial<Business>) => {
    if (!currentUser || !isMounted.current) return;
    
    try {
      await createBusiness(businessData);
    } catch (error) {
      console.error('Error creating business:', error);
      throw error;
    }
  };

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
  };

  const handleSearchClear = () => {
    setSearchQuery('');
  };

  const filteredBusinesses = searchQuery.trim() 
    ? searchBusinesses(searchQuery)
    : selectedCategory 
      ? businesses.filter(business => business.category.toLowerCase() === selectedCategory.toLowerCase())
      : businesses;

  const renderCategoryItem = ({ item }: { item: typeof categories[0] }) => (
    <TouchableOpacity 
      style={[
        styles.categoryItem, 
        selectedCategory === item.id && styles.categoryItemSelected
      ]}
      onPress={() => {
        if (isMounted.current) {
          setSelectedCategory(selectedCategory === item.id ? null : item.id);
        }
      }}
    >
      <item.icon size={20} color={selectedCategory === item.id ? COLORS.white : COLORS.primary[500]} />
      <Text style={[
        styles.categoryName,
        selectedCategory === item.id && styles.categoryNameSelected
      ]}>
        {item.name}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <TopBar 
        title="Vendors"
        showSearch={true}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onSearchClear={handleSearchClear}
      />
      
      <View style={styles.content}>
        {!searchQuery && (
          <View style={styles.categoriesContainer}>
            <FlatList
              data={categories}
              renderItem={renderCategoryItem}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesList}
            />
          </View>
        )}

        {/* My Businesses Section */}
        {userBusinesses.length > 0 && !searchQuery && (
          <View style={styles.myBusinessesSection}>
            <Text style={styles.sectionTitle}>My Vendors</Text>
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
                  onPress={() => {
                    if (isMounted.current) {
                      setShowCreateModal(true);
                    }
                  }}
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
        {userBusinesses.length === 0 && canCreateBusiness && !searchQuery && (
          <View style={styles.createBusinessCTA}>
            <Building size={48} color={COLORS.primary[500]} />
            <Text style={styles.createBusinessTitle}>Create Your Vendor Profile</Text>
            <Text style={styles.createBusinessDescription}>
              Set up your vendor profile and start connecting with customers.
            </Text>
            <Button
              title="Create Vendor Profile"
              onPress={() => {
                if (isMounted.current) {
                  setShowCreateModal(true);
                }
              }}
              variant="primary"
              style={styles.createBusinessButton}
            />
          </View>
        )}

        {/* All Businesses */}
        <View style={styles.allBusinessesSection}>
          {!searchQuery && !selectedCategory && (
            <Text style={styles.sectionTitle}>
              {searchQuery ? 'Search Results' : 'Discover Vendors'}
            </Text>
          )}
          <BusinessList
            businesses={filteredBusinesses}
            loading={loading}
            onBusinessPress={handleBusinessPress}
            onFollowPress={handleFollowPress}
            followingBusinessIds={followingBusinessIds}
            emptyTitle={searchQuery ? 'No results found' : 'No vendors yet'}
            emptyDescription={
              searchQuery 
                ? 'Try a different search term' 
                : 'Check back later for new vendors to discover!'
            }
          />
        </View>

        {/* Create Business Modal */}
        <CreateBusinessModal
          visible={showCreateModal}
          onClose={() => {
            if (isMounted.current) {
              setShowCreateModal(false);
            }
          }}
          onCreateBusiness={handleCreateBusiness}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  content: {
    flex: 1,
    paddingTop: SPACING.md,
  },
  categoriesContainer: {
    backgroundColor: COLORS.neutral[100],
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  categoriesList: {
    paddingHorizontal: SPACING.lg,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[200],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  categoryItemSelected: {
    backgroundColor: COLORS.primary[500],
  },
  categoryName: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
    marginLeft: SPACING.xs,
  },
  categoryNameSelected: {
    color: COLORS.white,
  },
  myBusinessesSection: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[700],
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
    backgroundColor: COLORS.neutral[200],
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
    color: COLORS.neutral[700],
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
    backgroundColor: COLORS.neutral[200],
    borderWidth: 2,
    borderColor: COLORS.primary[500],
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
    backgroundColor: COLORS.neutral[100],
    margin: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  createBusinessTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[700],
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
    backgroundColor: COLORS.primary[500],
  },
  allBusinessesSection: {
    flex: 1,
  },
});