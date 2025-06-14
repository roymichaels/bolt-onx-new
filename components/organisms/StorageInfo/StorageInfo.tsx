import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Database, HardDrive, Wifi, WifiOff } from 'lucide-react-native';
import { Text } from '@/components/atoms/Text/Text';
import { Button } from '@/components/atoms/Button/Button';
import { useOfflineSync } from '@/hooks/useOfflineSync';
import { dataSync } from '@/services/dataSync';
import { COLORS, SPACING, BORDER_RADIUS } from '@/styles/tokens';

export function StorageInfo() {
  const { isOnline, pendingOperations, forceSync, clearPending } = useOfflineSync();
  const [storageInfo, setStorageInfo] = useState<any>(null);

  useEffect(() => {
    loadStorageInfo();
  }, []);

  const loadStorageInfo = async () => {
    try {
      const info = await dataSync.getStorageInfo();
      setStorageInfo(info);
    } catch (error) {
      console.error('Error loading storage info:', error);
    }
  };

  const handleClearData = async () => {
    try {
      await dataSync.clearAllData();
      await loadStorageInfo();
    } catch (error) {
      console.error('Error clearing data:', error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Database size={24} color={COLORS.primary[500]} />
        <Text variant="h3" weight="bold" style={styles.title}>
          Storage & Sync
        </Text>
      </View>

      <View style={styles.statusCard}>
        <View style={styles.statusRow}>
          {isOnline ? (
            <Wifi size={20} color={COLORS.success} />
          ) : (
            <WifiOff size={20} color={COLORS.error} />
          )}
          <Text variant="body" style={styles.statusText}>
            {isOnline ? 'Online' : 'Offline'}
          </Text>
        </View>

        {pendingOperations > 0 && (
          <View style={styles.pendingRow}>
            <Text variant="caption" color={COLORS.warning}>
              {pendingOperations} operations pending sync
            </Text>
            <Button
              title="Sync Now"
              onPress={forceSync}
              variant="outline"
              size="sm"
              style={styles.syncButton}
            />
          </View>
        )}
      </View>

      {storageInfo && (
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <HardDrive size={16} color={COLORS.neutral[500]} />
            <Text variant="caption" color={COLORS.neutral[600]}>
              Cache Size: {storageInfo.cacheSize} items
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Database size={16} color={COLORS.neutral[500]} />
            <Text variant="caption" color={COLORS.neutral[600]}>
              Stored Items: {storageInfo.itemCount}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.actions}>
        <Button
          title="Refresh Info"
          onPress={loadStorageInfo}
          variant="outline"
          size="sm"
          style={styles.actionButton}
        />
        {pendingOperations > 0 && (
          <Button
            title="Clear Pending"
            onPress={clearPending}
            variant="outline"
            size="sm"
            style={styles.actionButton}
          />
        )}
        <Button
          title="Clear All Data"
          onPress={handleClearData}
          variant="outline"
          size="sm"
          style={[styles.actionButton, styles.dangerButton]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    margin: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    marginLeft: SPACING.sm,
  },
  statusCard: {
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  statusText: {
    marginLeft: SPACING.sm,
  },
  pendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  syncButton: {
    minWidth: 80,
  },
  infoCard: {
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  actionButton: {
    flex: 1,
    minWidth: 100,
  },
  dangerButton: {
    borderColor: COLORS.error,
  },
});