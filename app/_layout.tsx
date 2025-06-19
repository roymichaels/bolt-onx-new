import React from 'react';
import '@/utils/cryptoPolyfill';
import 'gun/sea';
import { useEffect, useRef, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { AuthService } from '@/services/auth';
import { OfflineIndicator } from '@/components/organisms/OfflineIndicator/OfflineIndicator';
import { View, Platform, I18nManager } from 'react-native';
import { registerSW } from '@/utils/registerSW';
import { TenantService } from '@/services/tenant/TenantService';
import { COLORS } from '@/utils/constants';
import UserProfileModal from '@/components/ui/UserProfileModal';
import ProfileModal from '@/components/ui/ProfileModal';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useGlobalUserData } from '@/hooks/useGlobalUserData';
import { eventEmitter } from '@/utils';
import { LanguageProvider } from '@/contexts/LanguageContext';
import AgeConfirmationModal from '@/components/ui/AgeConfirmationModal';
import { useAgeConfirmation } from '@/hooks/useAgeConfirmation';
import * as Sentry from 'sentry-expo';
import { ENV } from '@/config/environment';
import { ErrorBoundary } from '@/components/ErrorBoundary';

// Import debug tools in development
if (__DEV__) {
  import('@/utils/devTools');
}

SplashScreen.preventAutoHideAsync();

Sentry.init({
  dsn: ENV.SENTRY_DSN,
  enableInExpoDevelopment: true,
  debug: ENV.DEBUG_MODE,
});

export default function RootLayout() {
  const isMounted = useRef(true);
  const { currentUser } = useGlobalState();
  useGlobalUserData();
  const [showUserModal, setShowUserModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileUser, setProfileUser] = useState(null);
  const { confirmed, confirm } = useAgeConfirmation();
  useFrameworkReady();

  const [fontsLoaded, fontError] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-Medium': Inter_500Medium,
    'Inter-SemiBold': Inter_600SemiBold,
    'Inter-Bold': Inter_700Bold,
  });

  useEffect(() => {
    // Initialize auth service on app start - this is critical for session persistence
    const initializeAuth = async () => {
      try {
        console.log('App: Initializing auth service...');
        await AuthService.initialize();
        console.log('App: Auth service initialized successfully');
      } catch (error) {
        console.error('App: Failed to initialize auth service:', error);
      }
    };
    
    initializeAuth();

    const handleOpenProfileModal = (userData: any) => {
      if (userData && isMounted.current) {
        if (currentUser && userData.username === currentUser.username) {
          setShowProfileModal(true);
        } else {
          setProfileUser(userData);
          setShowUserModal(true);
        }
      }
    };

    const unsubscribe = eventEmitter.on('openProfileModal', handleOpenProfileModal);

    return () => {
      isMounted.current = false;
      unsubscribe();
    };
  }, []);

  const previousUser = useRef<typeof currentUser>(null);

  useEffect(() => {
    if (Platform.OS === 'web' && 'serviceWorker' in navigator) {
      const tenant = TenantService.resolve(window.location.hostname);
      const slug = tenant?.slug;
      if (currentUser) {
        registerSW(currentUser.username, slug);
      } else if (previousUser.current) {
        navigator.serviceWorker.getRegistration('/sw.js').then(reg => {
          reg?.active?.postMessage({ type: 'unsubscribe' });
        });
      }
      previousUser.current = currentUser;
    }
  }, [currentUser]);

  // Update Sentry user context when authentication state changes
  useEffect(() => {
    const user = currentUser
      ? { id: currentUser.id, username: currentUser.username }
      : null;

    if (Platform.OS === 'web' && Sentry.Browser?.setUser) {
      Sentry.Browser.setUser(user);
    } else if (Sentry.Native?.setUser) {
      Sentry.Native.setUser(user);
    }
  }, [currentUser]);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if ((!fontsLoaded && !fontError) || confirmed === null) {
    return null;
  }

  return (
    <ErrorBoundary>
    <LanguageProvider>
    <View style={{ flex: 1, backgroundColor: COLORS.neutral[50], direction: I18nManager.isRTL ? 'rtl' : 'ltr' }}>
      <OfflineIndicator />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="stories/create" options={{ presentation: 'modal' }} />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="light" />

      {/* Profile Modal for current user */}
      <ProfileModal
        visible={showProfileModal}
        onClose={() => setShowProfileModal(false)}
      />

      {/* User Profile Modal for other users */}
      <UserProfileModal
        visible={showUserModal}
        onClose={() => setShowUserModal(false)}
        user={profileUser}
      />

      {/* Age confirmation modal shown on first launch */}
      <AgeConfirmationModal visible={confirmed === false} onConfirm={confirm} />
    </View>
    </LanguageProvider>
    </ErrorBoundary>
  );
}
