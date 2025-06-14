import 'gun/sea';
import { useEffect } from 'react';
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
import { dataSync } from '@/services/dataSync';
import { OfflineIndicator } from '@/components/molecules/OfflineIndicator/OfflineIndicator';

// Import debug tools in development
if (__DEV__) {
  import('@/utils/devTools');
}

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useFrameworkReady();

  const [fontsLoaded, fontError] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-Medium': Inter_500Medium,
    'Inter-SemiBold': Inter_600SemiBold,
    'Inter-Bold': Inter_700Bold,
  });

  useEffect(() => {
    // Initialize services on app start
    const initializeServices = async () => {
      try {
        console.log('App: Initializing services...');
        
        // Initialize data sync service (includes local database and offline sync)
        await dataSync.initialize();
        console.log('App: Data sync service initialized');
        
        // Initialize auth service
        await AuthService.initialize();
        console.log('App: Auth service initialized');
        
        console.log('App: All services initialized successfully');
      } catch (error) {
        console.error('App: Failed to initialize services:', error);
      }
    };
    
    initializeServices();
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <>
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
      <StatusBar style="auto" />
    </>
  );
}