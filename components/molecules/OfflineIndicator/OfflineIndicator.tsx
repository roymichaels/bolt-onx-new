import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { WifiOff, Wifi, RefreshCw } from 'lucide-react-native';
import { Text } from '@/components/atoms/Text/Text';
import { useOfflineSync } from '@/hooks/useOfflineSync';
import { COLORS, SPACING, BORDER_RADIUS } from '@/styles/tokens';

export function OfflineIndicator() {
  const { isOnline, pendingOperations, forceSync } = useOfflineSync();

  if (isOnline && pendingOperations === 0) {
    return null; // Don't show anything when online and synced
  }

  return (
    <View style={[
      styles.container,
      !isOnline ? styles.offline : styles.syncing
    ]}>
      <View style={styles.content}>
        {!isOnline ? (
          <WifiOff size={16} color={COLORS.white} />
        ) : (
          <Wifi size={16} color={COLORS.white} />
        )}
        
        <Text variant="caption" color={COLORS.white} style={styles.text}>
          {!isOnline 
            ? 'Offline' 
            : `Syncing ${pendingOperations} items...`
          }
        </Text>
        
        {pendingOperations > 0 && (
          <TouchableOpacity onPress={forceSync} style={styles.syncButton}>
            <RefreshCw size={14} color={COLORS.white} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
  },
  offline: {
    backgroundColor: COLORS.error,
  },
  syncing: {
    backgroundColor: COLORS.warning,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    marginLeft: SPACING.xs,
    fontWeight: '500',
  },
  syncButton: {
    marginLeft: SPACING.sm,
    padding: SPACING.xs,
  },
});