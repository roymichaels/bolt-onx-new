import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, TextInput, Platform } from 'react-native';
import { router, usePathname } from 'expo-router';
import { Search, X, User, Settings, LogOut } from 'lucide-react-native';
import { useGlobalState } from '@/hooks/useGlobalState';
import { AuthService } from '@/services/auth';
import Avatar from '@/components/ui/Avatar';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';

interface TopBarProps {
  title?: string;
  showSearch?: boolean;
  searchQuery?: string;
  onSearchChange?: (text: string) => void;
  onSearchSubmit?: () => void;
  onSearchClear?: () => void;
}

export default function TopBar({
  title,
  showSearch = false,
  searchQuery = '',
  onSearchChange,
  onSearchSubmit,
  onSearchClear,
}: TopBarProps) {
  const { currentUser } = useGlobalState();
  const pathname = usePathname();
  const [showDropdown, setShowDropdown] = useState(false);

  // Get page title based on current route if not provided
  const getPageTitle = () => {
    if (title) return title;
    
    if (pathname.includes('/messages')) return 'Messages';
    if (pathname.includes('/discovery')) return 'Discover';
    if (pathname.includes('/businesses')) return 'Vendors';
    if (pathname.includes('/profile')) return 'Profile';
    return 'Home';
  };

  const handleLogout = async () => {
    setShowDropdown(false);
    try {
      await AuthService.logout();
      router.replace('/(auth)/login');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const navigateToProfile = () => {
    setShowDropdown(false);
    router.push('/(tabs)/profile');
  };

  const navigateToSettings = () => {
    setShowDropdown(false);
    // Navigate to settings page when available
    // router.push('/(tabs)/settings');
  };

  const navigateToLogin = () => {
    setShowDropdown(false);
    router.push('/(auth)/login');
  };

  return (
    <View style={styles.container}>
      {/* Logo */}
      <View style={styles.logoContainer}>
        <Image 
          source={{ uri: 'https://stackblitz.com/storage/blobs/eyJfcmFpbHMiOnsibWVzc2FnZSI6IkJBaHBCRXR5SXdFPSIsImV4cCI6bnVsbCwicHVyIjoiYmxvYl9pZCJ9fQ==--3db7fa17a09800d0469b62b1dd1e1d1ef087fc24//icon.png' }}
          style={styles.logo}
        />
      </View>

      {/* Title */}
      <Text style={styles.title}>{getPageTitle()}</Text>

      {/* Right Section: Search & Profile */}
      <View style={styles.rightSection}>
        {showSearch && (
          <View style={styles.searchContainer}>
            <Search size={16} color={COLORS.neutral[300]} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search..."
              placeholderTextColor={COLORS.neutral[300]}
              value={searchQuery}
              onChangeText={onSearchChange}
              onSubmitEditing={onSearchSubmit}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={onSearchClear}>
                <X size={16} color={COLORS.neutral[300]} />
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Profile Avatar & Dropdown */}
        <View style={styles.profileContainer}>
          <TouchableOpacity 
            onPress={() => setShowDropdown(!showDropdown)}
            style={styles.avatarButton}
          >
            <Avatar
              source={currentUser?.avatar}
              name={currentUser?.fullName || 'User'}
              size="sm"
            />
          </TouchableOpacity>

          {showDropdown && (
            <View style={styles.dropdown}>
              {currentUser ? (
                <>
                  <TouchableOpacity style={styles.dropdownItem} onPress={navigateToProfile}>
                    <User size={16} color={COLORS.neutral[600]} />
                    <Text style={styles.dropdownText}>Profile</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.dropdownItem} onPress={navigateToSettings}>
                    <Settings size={16} color={COLORS.neutral[600]} />
                    <Text style={styles.dropdownText}>Settings</Text>
                  </TouchableOpacity>
                  <View style={styles.divider} />
                  <TouchableOpacity style={styles.dropdownItem} onPress={handleLogout}>
                    <LogOut size={16} color={COLORS.error} />
                    <Text style={[styles.dropdownText, { color: COLORS.error }]}>Logout</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity style={styles.dropdownItem} onPress={navigateToLogin}>
                  <LogOut size={16} color={COLORS.primary[500]} />
                  <Text style={styles.dropdownText}>Login</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.neutral[100],
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    width: '100%',
    zIndex: 10,
  },
  logoContainer: {
    width: 32,
    height: 32,
  },
  logo: {
    width: 32,
    height: 32,
    resizeMode: 'contain',
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.primary[500],
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    zIndex: -1,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    marginRight: SPACING.md,
    maxWidth: 200,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginLeft: SPACING.xs,
    marginRight: SPACING.xs,
    padding: 0,
    height: 24,
  },
  profileContainer: {
    position: 'relative',
  },
  avatarButton: {
    borderRadius: BORDER_RADIUS.full,
  },
  dropdown: {
    position: 'absolute',
    top: 40,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    width: 160,
    ...Platform.select({
      web: {
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
      },
      default: {
        shadowColor: COLORS.black,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 4,
      },
    }),
    zIndex: 100,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
  },
  dropdownText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginLeft: SPACING.sm,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.neutral[200],
    marginVertical: SPACING.xs,
  },
});