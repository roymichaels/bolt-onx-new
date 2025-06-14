import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Database, HardDrive, Wifi } from 'lucide-react-native';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { StorageService } from '@/services/storage';

interface StorageStats {
  totalKeys: number;
  estimatedSize: string;
  lastSync: string | null;
}

export default function StorageInfo() {
  const [storageStats, setStorageStats] = useState<StorageStats>({
    totalKeys: 0,
    estimatedSize: '0 KB',
    lastSync: null,
  });
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    loadStorageStats();
  }, []);

  const loadStorageStats = async () => {
    try {
      const keys = await StorageService.getAllKeys();
      const totalKeys = keys.length;
      
      // Estimate storage size (rough calculation)
      let totalSize = 0;
      for (const key of keys) {
        const value = await StorageService.get(key);
        if (value) {
          totalSize += JSON.stringify(value).length;
        }
      }
      
      const estimatedSize = formatBytes(totalSize);
      const lastSync = await StorageService.get('last_sync_time');
      
      setStorageStats({
        totalKeys,
        estimatedSize,
        lastSync: lastSync ? new Date(lastSync).toLocaleString() : null,
      });
    } catch (error) {
      console.error('Error loading storage stats:', error);
    }
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const clearStorage = async () => {
    setIsClearing(true);
    try {
      await StorageService.clear();
      await loadStorageStats();
    } catch (error) {
      console.error('Error clearing storage:', error);
    } finally {
      setIsClearing(false);
    }
  };

  const syncData = async () => {
    try {
      // Update last sync time
      await StorageService.set('last_sync_time', new Date().toISOString());
      await loadStorageStats();
    } catch (error) {
      console.error('Error syncing data:', error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Database size={24} color={COLORS.primary[500]} />
        <Text style={styles.title}>Local Storage</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <HardDrive size={20} color={COLORS.neutral[500]} />
          <View style={styles.statContent}>
            <Text style={styles.statLabel}>Storage Used</Text>
            <Text style={styles.statValue}>{storageStats.estimatedSize}</Text>
          </View>
        </View>

        <View style={styles.statItem}>
          <Database size={20} color={COLORS.neutral[500]} />
          <View style={styles.statContent}>
            <Text style={styles.statLabel}>Total Keys</Text>
            <Text style={styles.statValue}>{storageStats.totalKeys}</Text>
          </View>
        </View>

        <View style={styles.statItem}>
          <Wifi size={20} color={COLORS.neutral[500]} />
          <View style={styles.statContent}>
            <Text style={styles.statLabel}>Last Sync</Text>
            <Text style={styles.statValue}>
              {storageStats.lastSync || 'Never'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          title="Sync Data"
          onPress={syncData}
          variant="outline"
          size="sm"
          style={styles.actionButton}
        />
        <Button
          title="Clear Storage"
          onPress={clearStorage}
          variant="outline"
          size="sm"
          loading={isClearing}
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
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginLeft: SPACING.sm,
  },
  statsContainer: {
    marginBottom: SPACING.md,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  statContent: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  statValue: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  actionButton: {
    flex: 1,
  },
  dangerButton: {
    borderColor: COLORS.error,
  },
});