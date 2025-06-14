import React from 'react';
import 'gun/sea';
import { useEffect, useRef, useState } from 'react';
import { Stack, router } from 'expo-router';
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
import { View, Platform } from 'react-native';
import { COLORS } from '@/utils/constants';
import { useGlobalState } from '@/hooks/useGlobalState';

// Import debug tools in development
if (__DEV__) {
  import('@/utils/devTools');
}

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const isMounted = useRef(true);
  const { currentUser } = useGlobalState();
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

    // Set up global event listener for profile modal - only on web platform
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('openProfileModal', handleOpenProfileModal);
    }

    return () => {
      isMounted.current = false;
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('openProfileModal', handleOpenProfileModal);
      }
    };
  }, []);

  const handleOpenProfileModal = (event: any) => {
    // This function is only used on web platform
    // For mobile, we'll navigate to the profile page instead
    if (Platform.OS === 'web') {
      const userData = event.detail;
      if (userData && isMounted.current) {
        // Navigate to profile page with user data
        router.push({
          pathname: '/profile/[username]',
          params: { username: userData.username }
        });
      }
    }
  };

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.neutral[50] }}>
      <OfflineIndicator />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Group>
          <Stack.Screen name="(auth)" />
        </Stack.Group>
        <Stack.Group>
          <Stack.Screen name="(tabs)" />
        </Stack.Group>
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="light" />
    </View>
  );
}