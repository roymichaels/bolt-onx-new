import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Platform,
  Dimensions,
  ViewStyle,
  TextStyle,
  Image,
} from 'react-native';
import { Search, Info, X, Settings, LogOut, User } from 'lucide-react-native';
import { router } from 'expo-router';
import Avatar from '@/components/ui/Avatar';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { BlurView } from 'expo-blur';
import { useLanguage } from '@/contexts/LanguageContext';
import { AuthService } from '@/services/auth';
import { useGlobalState } from '@/hooks/useGlobalState';
import { eventEmitter } from '@/utils';
import i18n from '@/i18n';
import LanguageSwitcher from '@/components/ui/LanguageSwitcher';
import { LinearGradient } from 'expo-linear-gradient';

interface GlobalHeaderProps {
  title?: string;
  subtitle?: string;
  showSearch?: boolean;
  onSearch?: (query: string) => void;
  searchPlaceholder?: string;
  autoShowSearchInput?: boolean;
  logoUri?: string;
  /** Optional banner image URI displayed behind the header */
  bannerUri?: string;
  onLogoPreview?: () => void;
  onLogoUpload?: () => void;
  onEditBranding?: () => void;
  /**
   * Controls visibility of the dashboard button inside the profile dropdown.
   * Defaults to `true` to preserve existing behaviour.
   */
  showDashboardButton?: boolean;
  /** Show an information button next to the search icon */
  onInfoPress?: () => void;
}

const { width } = Dimensions.get('window');
const isSmallScreen = width < 768;

export function GlobalHeader({
  title = i18n.t('tabs.home'),
  subtitle,
  showSearch = true,
  onSearch,
  searchPlaceholder = i18n.t('header.searchPlaceholder'),
  autoShowSearchInput = false,
  logoUri,
  bannerUri,
  onLogoPreview,
  onLogoUpload,
  onEditBranding,
  showDashboardButton = true,
  onInfoPress,
}: GlobalHeaderProps) {
  const isMounted = useRef(true);
  const { currentUser } = useGlobalState();
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showLogoMenu, setShowLogoMenu] = useState(false);
  // Re-render when language changes to update translated strings
  useLanguage();

  useEffect(() => {
    if (autoShowSearchInput) {
      setShowSearchInput(true);
    }
  }, [autoShowSearchInput]);

  const handleSearchChange = (text: string) => {
    if (!isMounted.current) return;
    setSearchQuery(text);
    if (onSearch) onSearch(text);
  };

  const toggleSearch = () => {
    if (!isMounted.current) return;
    setShowSearchInput(!showSearchInput);
    if (showSearchInput) {
      setSearchQuery('');
      if (onSearch) onSearch('');
    }
  };

  const handleLogout = async () => {
    try {
      await AuthService.logout();
      router.replace('/(auth)/login');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const navigateToProfile = () => {
    setShowDropdown(false);
    router.push('/(tabs)/profile' as any);
  };

  const openProfileModal = () => {
    setShowDropdown(false);
    if (currentUser) {
      eventEmitter.emit('openProfileModal', {
        username: currentUser.username,
        fullName: currentUser.fullName,
        avatar: currentUser.avatar,
        role: currentUser.role || 'user',
        roleLevel: 1,
        roleCategory: 'user',
        grantedAt: new Date().toISOString(),
        grantedBy: 'system',
        isOnline: true,
        lastSeen: new Date().toISOString(),
        joinedAt: new Date().toISOString(),
        interests: ['Cannabis', 'Wellness'],
      });
    }
  };

  return (
    <View style={styles.container}>
      {bannerUri && (
        <Image
          source={{ uri: bannerUri }}
          style={styles.banner}
          resizeMode="cover"
        />
      )}
      <LinearGradient
        colors={[COLORS.neutral[100], COLORS.neutral[50]]}
        style={StyleSheet.absoluteFill}
      />
      <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />

      <View style={styles.headerLeft}>
        {logoUri && (
          <TouchableOpacity
            onPress={() => setShowLogoMenu(!showLogoMenu)}
            activeOpacity={0.7}
          >
            <Avatar source={logoUri} size="sm" style={styles.logoAvatar} />
          </TouchableOpacity>
        )}
        {showLogoMenu && (
          <View style={styles.logoDropdownMenu}>
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setShowLogoMenu(false);
                onLogoPreview && onLogoPreview();
              }}
            >
              <Text style={styles.dropdownItemText}>Preview Image</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setShowLogoMenu(false);
                onLogoUpload && onLogoUpload();
              }}
            >
              <Text style={styles.dropdownItemText}>Upload New Image</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setShowLogoMenu(false);
                onEditBranding && onEditBranding();
              }}
            >
              <Text style={styles.dropdownItemText}>Edit Branding</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {showSearchInput ? (
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChangeText={handleSearchChange}
            placeholderTextColor={COLORS.neutral[300]}
            autoFocus
          />
          <TouchableOpacity
            style={styles.searchButton}
            onPress={toggleSearch}
            activeOpacity={0.7}
          >
            <X size={24} color={COLORS.neutral[300]} />
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.headerMiddle}>
            <Text style={styles.headerTitle}>{title}</Text>
            {subtitle && <Text style={styles.headerSubtitle}>{subtitle}</Text>}
          </View>

          <View style={styles.headerActions}>
            {showSearch && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={toggleSearch}
                activeOpacity={0.7}
              >
                <Search size={24} color={COLORS.neutral[300]} />
              </TouchableOpacity>
            )}
            {onInfoPress && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={onInfoPress}
                activeOpacity={0.7}
              >
                <Info size={24} color={COLORS.neutral[300]} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.profileButton}
              onPress={() => setShowDropdown(!showDropdown)}
              activeOpacity={0.7}
            >
              <Avatar
                source={currentUser?.avatar}
                name={currentUser?.fullName || ''}
                size="sm"
              />
            </TouchableOpacity>
          </View>
        </>
      )}

      {showDropdown && (
        <View style={styles.dropdownMenu}>
          <TouchableOpacity
            style={styles.dropdownItem}
            onPress={openProfileModal}
          >
            <User size={20} color={COLORS.neutral[600]} />
            <Text style={styles.dropdownItemText}>
              {i18n.t('header.profile')}
            </Text>
          </TouchableOpacity>

          {showDashboardButton && (
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setShowDropdown(false);
                router.push('/(tabs)/dashboard');
              }}
            >
              <Settings size={20} color={COLORS.neutral[600]} />
              <Text style={styles.dropdownItemText}>
                {i18n.t('header.dashboard')}
              </Text>
            </TouchableOpacity>
          )}

          <View style={styles.languageWrapper}>
            <LanguageSwitcher />
          </View>

          {currentUser && (
            <Text style={styles.dropdownUsername}>@{currentUser.username}</Text>
          )}

          <TouchableOpacity
            style={[styles.dropdownItem, styles.logoutItem]}
            onPress={handleLogout}
          >
            <LogOut size={20} color={COLORS.error} />
            <Text style={styles.logoutText}>{i18n.t('general.logout')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

interface GlobalHeaderStyles {
  gradient: ViewStyle;
  container: ViewStyle;
  banner: ViewStyle;
  headerLeft: ViewStyle;
  logoText: TextStyle;
  welcomeContainer: ViewStyle;
  welcomeText: TextStyle;
  usernameText: TextStyle;
  headerMiddle: ViewStyle;
  headerTitle: TextStyle;
  headerSubtitle: TextStyle;
  headerActions: ViewStyle;
  actionButton: ViewStyle;
  profileButton: ViewStyle;
  searchContainer: ViewStyle;
  searchInput: TextStyle;
  searchButton: ViewStyle;
  dropdownMenu: ViewStyle;
  dropdownItem: ViewStyle;
  dropdownItemText: TextStyle;
  logoutItem: ViewStyle;
  logoutText: TextStyle;
  languageWrapper: ViewStyle;
  dropdownUsername: TextStyle;
  logoDropdownMenu: ViewStyle;
}

const styles = StyleSheet.create<GlobalHeaderStyles>({
  gradient: {
    width: '100%',
  },
  container: {
    paddingLeft: 12,
    paddingRight: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    position: 'relative',
    zIndex: 1000,
    width: '100%',
    overflow: 'visible',
    ...Platform.select({
      web: {
        maxWidth: '100%',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr',
      },
    }),
    ...(Platform.OS === 'web'
      ? ({ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr' } as any)
      : {}),
  },
  banner: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  headerLeft: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    flex: 1,
  },
  logoAvatar: {
    marginRight: SPACING.sm,
  },
  logoText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.primary[500],
    marginRight: SPACING.sm,
  },
  welcomeContainer: {
    flexDirection: 'column',
    ...Platform.select({
      web: {
        display: width > 768 ? 'flex' : 'none',
      },
    }),
  },
  welcomeText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  usernameText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  headerMiddle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.primary[500],
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-end',
  },
  actionButton: {
    padding: SPACING.sm,
    marginRight: SPACING.sm,
  },
  profileButton: {
    borderRadius: BORDER_RADIUS.full,
    overflow: 'hidden',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    backgroundColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  searchButton: {
    padding: SPACING.sm,
    marginLeft: SPACING.sm,
  },
  dropdownMenu: {
    position: 'absolute',
    top: 70,
    right: SPACING.lg,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    width: 180,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
    zIndex: 10000, // Ensure dropdown appears above all other elements
  },
  logoDropdownMenu: {
    position: 'absolute',
    top: 50,
    left: SPACING.sm,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    width: 160,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
    zIndex: 20,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.sm,
  },
  dropdownItemText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginLeft: SPACING.md,
  },
  languageWrapper: {
    alignItems: 'center',
    marginVertical: SPACING.sm,
  },
  dropdownUsername: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[500],
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  logoutItem: {
    marginTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
    paddingTop: SPACING.md,
  },
  logoutText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.error,
    marginLeft: SPACING.md,
  },
});
