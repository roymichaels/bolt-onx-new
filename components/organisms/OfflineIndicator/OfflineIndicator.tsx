import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES } from '@/utils/constants';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(true);
  const isMounted = useRef(true);

  useEffect(() => {
    // For web environment only
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof navigator !== 'undefined') {
      const handleOnline = () => {
        if (isMounted.current) {
          setIsOnline(true);
        }
      };
      
      const handleOffline = () => {
        if (isMounted.current) {
          setIsOnline(false);
        }
      };
      
      // Set initial state
      setIsOnline(navigator.onLine);
      
      // Add event listeners
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      
      // Cleanup
      return () => {
        isMounted.current = false;
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
    
    // For native environment, we would use NetInfo from react-native-community
    // But for now, just assume we're online
    return () => {
      isMounted.current = false;
    };
  }, []);

  if (isOnline) {
    return null; // Don't show anything when online
  }

  return (
    <View style={styles.container}>
      <WifiOff size={16} color={COLORS.white} />
      <Text style={styles.text}>You're offline</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.error,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    justifyContent: 'center',
  },
  text: {
    color: COLORS.white,
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    marginLeft: SPACING.xs,
  },
});