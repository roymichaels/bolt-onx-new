import React, { useEffect, useRef, useState } from 'react';
import '@/utils/cryptoPolyfill';
import 'gun/sea';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  Rubik_400Regular,
  Rubik_500Medium,
  Rubik_600SemiBold,
  Rubik_700Bold,
} from '@expo-google-fonts/rubik';
import * as SplashScreen from 'expo-splash-screen';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { AuthService } from '@/services/auth';
import { OfflineIndicator } from '@/components/organisms/OfflineIndicator/OfflineIndicator';
import { View, Platform, I18nManager } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { registerSW } from '@/utils/registerSW';
import { TenantService } from '@/services/tenant/TenantService';
import { COLORS } from '@/utils/constants';
import UserProfileModal from '@/components/ui/UserProfileModal';
import ProfileModal from '@/components/ui/ProfileModal';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useGlobalUserData } from '@/hooks/useGlobalUserData';
import { eventEmitter } from '@/utils';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { NetworkProvider } from '@/contexts/NetworkContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import AgeConfirmationModal from '@/components/ui/AgeConfirmationModal';
import { useAgeConfirmation } from '@/hooks/useAgeConfirmation';
import InstallPrompt from '@/components/ui/InstallPrompt';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { patchReactNativeSvg } from '@/utils/fixReactNativeSvg';

// Import debug tools in development
if (__DEV__) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  require('../utils/devTools');
  patchReactNativeSvg();
}

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <NetworkProvider>
          <ThemeProvider>
            <SettingsProvider>
              <AppContainer />
            </SettingsProvider>
          </ThemeProvider>
        </NetworkProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}

function AppContainer() {
  const isMounted = useRef(true);
  const { currentUser } = useGlobalState();
  useGlobalUserData();
  const [showUserModal, setShowUserModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileUser, setProfileUser] = useState(null);
  const { confirmed, confirm } = useAgeConfirmation();
  useFrameworkReady();
  const { language } = useLanguage();
  const { shouldShowInstall, promptInstall } = useInstallPrompt();

  const [fontsLoaded, fontError] = useFonts({
    'Inter-Regular': language === 'he' ? Rubik_400Regular : Inter_400Regular,
    'Inter-Medium': language === 'he' ? Rubik_500Medium : Inter_500Medium,
    'Inter-SemiBold': language === 'he' ? Rubik_600SemiBold : Inter_600SemiBold,
    'Inter-Bold': language === 'he' ? Rubik_700Bold : Inter_700Bold,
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

    const unsubscribe = eventEmitter.on(
      'openProfileModal',
      handleOpenProfileModal,
    );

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
        navigator.serviceWorker.getRegistration('/sw.js').then((reg) => {
          reg?.active?.postMessage({ type: 'unsubscribe' });
        });
      }
      previousUser.current = currentUser;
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
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.neutral[50] }}>
        <OfflineIndicator />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="stories/create"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="banners/create"
            options={{ presentation: 'modal' }}
          />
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
        <AgeConfirmationModal
          visible={confirmed === false}
          onConfirm={confirm}
        />
        {currentUser && (
          <InstallPrompt
            visible={shouldShowInstall}
            onInstall={promptInstall}
          />
        )}
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}
