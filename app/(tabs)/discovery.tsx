import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { WifiOff, Plus, Search, X, MessageCircle, Phone, Video, MoveVertical as MoreVertical, Users } from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useBusinesses, useUserBusinesses } from '@/hooks/useBusiness';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { formatTimeAgo } from '@/utils/helpers';
import TopBar from '@/components/ui/TopBar';

export default function DiscoveryScreen() {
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
    { id: 'cannabis', name: 'Cannabis', icon: Users },
    { id: 'psychedelics', name: 'Psychedelics', icon: Users },
    { id: 'accessories', name: 'Accessories', icon: Users },
    { id: 'wellness', name: 'Wellness', icon: Users },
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

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
  };

  const handleSearchClear = () => {
    setSearchQuery('');
  };

  return (
    <SafeAreaView style={styles.container}>
      <TopBar 
        title="Discover"
        showSearch={true}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onSearchClear={handleSearchClear}
      />
      
      <View style={styles.content}>
        {/* Rest of your component */}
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
  // Rest of your styles
});