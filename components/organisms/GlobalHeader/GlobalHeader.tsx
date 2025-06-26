// components/organisms/GlobalHeader/GlobalHeader.tsx
import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Image,
  Platform,
  Dimensions,
  ViewStyle,
  TextStyle,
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

export interface GlobalHeaderProps {
  title?: string;
  subtitle?: string;
  showSearch?: boolean;
  onSearch?: (query: string) => void;
  searchPlaceholder?: string;
  autoShowSearchInput?: boolean;
  logoUri?: string;
  bannerUri?: string;
  onLogoPreview?: () => void;
  onLogoUpload?: () => void;
  onEditBranding?: () => void;
  showDashboardButton?: boolean;
  onInfoPress?: () => void;
}

const { width } = Dimensions.get('window');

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
  const [showSearchInput, setShowSearchInput] = useState(autoShowSearchInput);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showLogoMenu, setShowLogoMenu] = useState(false);

  useLanguage(); // re-render on language change

  const handleSearchChange = (text: string) => {
    if (!isMounted.current) return;
    setSearchQuery(text);
    onSearch?.(text);
  };

  const toggleSearch = () => {
    if (!isMounted.current) return;
    if (showSearchInput) {
      setSearchQuery('');
      onSearch?.('');
    }
    setShowSearchInput((v) => !v);
  };

  const handleLogout = async () => {
    await AuthService.logout();
    router.replace('/(auth)/login');
  };

  const openProfileModal = () => {
    setShowDropdown(false);
    currentUser &&
      eventEmitter.emit('openProfileModal', {
        username: currentUser.username,
        fullName: currentUser.fullName,
        avatar: currentUser.avatar,
        role: currentUser.role,
      });
  };

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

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
        colors={[COLORS.neutral[100], COLORS.neutral[50]] as const}
        style={StyleSheet.absoluteFill}
      />
      <BlurView tint="dark" intensity={25} style={StyleSheet.absoluteFill} />

      {showSearchInput ? (
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder={searchPlaceholder}
            placeholderTextColor={COLORS.neutral[300]}
            value={searchQuery}
            onChangeText={handleSearchChange}
            autoFocus
          />
          <TouchableOpacity onPress={toggleSearch} style={styles.searchButton}>
            <X size={24} color={COLORS.neutral[300]} />
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.headerLeft}>
            {logoUri && (
              <>
                <TouchableOpacity
                  onPress={() => setShowLogoMenu((v) => !v)}
                  style={styles.logoButton}
                >
                  <Avatar source={logoUri} size="sm" />
                </TouchableOpacity>
                {showLogoMenu && (
                  <View style={styles.logoDropdownMenu}>
                    <TouchableOpacity
                      onPress={() => {
                        setShowLogoMenu(false);
                        onLogoPreview?.();
                      }}
                      style={styles.dropdownItem}
                    >
                      <Text style={styles.dropdownItemText}>Preview Image</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setShowLogoMenu(false);
                        onLogoUpload?.();
                      }}
                      style={styles.dropdownItem}
                    >
                      <Text style={styles.dropdownItemText}>
                        Upload New Image
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setShowLogoMenu(false);
                        onEditBranding?.();
                      }}
                      style={styles.dropdownItem}
                    >
                      <Text style={styles.dropdownItemText}>Edit Branding</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}
          </View>

          <View style={styles.headerMiddle}>
            <Text style={styles.headerTitle}>{title}</Text>
            {subtitle && <Text style={styles.headerSubtitle}>{subtitle}</Text>}
          </View>

          <View style={styles.headerActions}>
            {showSearch && (
              <TouchableOpacity
                onPress={toggleSearch}
                style={styles.actionButton}
              >
                <Search size={24} color={COLORS.neutral[300]} />
              </TouchableOpacity>
            )}
            {onInfoPress && (
              <TouchableOpacity
                onPress={onInfoPress}
                style={styles.actionButton}
              >
                <Info size={24} color={COLORS.neutral[300]} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => setShowDropdown((v) => !v)}
              style={styles.profileButton}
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
            onPress={openProfileModal}
            style={styles.dropdownItem}
          >
            <User size={20} color={COLORS.neutral[600]} />
            <Text style={styles.dropdownItemText}>
              {i18n.t('header.profile')}
            </Text>
          </TouchableOpacity>

          {showDashboardButton && (
            <TouchableOpacity
              onPress={() => {
                setShowDropdown(false);
                router.push('/(tabs)/dashboard');
              }}
              style={styles.dropdownItem}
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
            onPress={handleLogout}
            style={[styles.dropdownItem, styles.logoutItem]}
          >
            <LogOut size={20} color={COLORS.error} />
            <Text style={styles.logoutText}>{i18n.t('general.logout')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

interface Styles {
  container: ViewStyle;
  banner: ViewStyle;
  headerLeft: ViewStyle;
  logoButton: ViewStyle;
  logoDropdownMenu: ViewStyle;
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
}

const styles = StyleSheet.create<Styles>({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    position: 'relative',
    zIndex: 1000,
  },
  banner: {
    ...StyleSheet.absoluteFillObject,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoButton: {
    marginRight: SPACING.sm,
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
  headerMiddle: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.neutral[800],
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.neutral[500],
  },
  headerActions: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    marginLeft: SPACING.sm,
  },
  profileButton: {
    marginLeft: SPACING.sm,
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
    color: COLORS.neutral[600],
  },
  searchButton: {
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
    zIndex: 10000,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  dropdownItemText: {
    marginLeft: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[600],
  },
  logoutItem: {
    marginTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
    paddingTop: SPACING.md,
  },
  logoutText: {
    marginLeft: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.error,
  },
  languageWrapper: {
    marginVertical: SPACING.sm,
    alignItems: 'center',
  },
  dropdownUsername: {
    textAlign: 'center',
    color: COLORS.neutral[500],
    marginVertical: SPACING.xs,
  },
});
