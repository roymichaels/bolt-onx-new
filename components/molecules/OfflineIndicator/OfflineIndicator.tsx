import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react-native';
import { offlineSyncService } from '@/services/offlineSync';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';

interface OfflineIndicatorProps {
  style?: any;
}

export default function OfflineIndicator({ style }: OfflineIndicatorProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [queueCount, setQueueCount] = useState(0);
  const [fadeAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    // Listen for network status changes
    const unsubscribeNetwork = offlineSyncService.onNetworkStatusChange((online) => {
      setIsOnline(online);
      
      if (online) {
        // Fade in when coming online
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
        
        // Fade out after 3 seconds
        setTimeout(() => {
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }).start();
        }, 3000);
      } else {
        // Show immediately when offline
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      }
    });

    // Listen for sync status changes
    const unsubscribeSync = offlineSyncService.onSyncStatusChange((syncing, count) => {
      setIsSyncing(syncing);
      setQueueCount(count);
    });

    return () => {
      unsubscribeNetwork();
      unsubscribeSync();
    };
  }, [fadeAnim]);

  const getIndicatorStyle = () => {
    if (!isOnline) {
      return [styles.indicator, styles.offline];
    } else if (isSyncing) {
      return [styles.indicator, styles.syncing];
    } else {
      return [styles.indicator, styles.online];
    }
  };

  const getIcon = () => {
    if (!isOnline) {
      return <WifiOff size={16} color={COLORS.white} />;
    } else if (isSyncing) {
      return <RefreshCw size={16} color={COLORS.white} />;
    } else {
      return <Wifi size={16} color={COLORS.white} />;
    }
  };

  const getText = () => {
    if (!isOnline) {
      return queueCount > 0 ? `Offline (${queueCount} pending)` : 'Offline';
    } else if (isSyncing) {
      return queueCount > 0 ? `Syncing (${queueCount} left)` : 'Syncing...';
    } else {
      return 'Online';
    }
  };

  // Don't show indicator if online and not syncing (unless just came online)
  if (isOnline && !isSyncing && fadeAnim._value === 0) {
    return null;
  }

  return (
    <Animated.View style={[getIndicatorStyle(), { opacity: fadeAnim }, style]}>
      {getIcon()}
      <Text style={styles.text}>{getText()}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  indicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    right: SPACING.md,
    zIndex: 1000,
  },
  offline: {
    backgroundColor: COLORS.error,
  },
  syncing: {
    backgroundColor: COLORS.warning,
  },
  online: {
    backgroundColor: COLORS.success,
  },
  text: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.white,
    marginLeft: SPACING.xs,
  },
});

export { OfflineIndicator }