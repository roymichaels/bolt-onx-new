import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Trash2, Database, Wifi, WifiOff, RefreshCw } from 'lucide-react-native';
import Button from '@/components/ui/Button';
import { StorageService } from '@/services/storage';
import { localDatabaseService } from '@/services/localDatabase';
import { offlineSyncService } from '@/services/offlineSync';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';

interface StorageInfoProps {
  onClose?: () => void;
}

export default function StorageInfo({ onClose }: StorageInfoProps) {
  const [storageData, setStorageData] = useState<any>({});
  const [isOnline, setIsOnline] = useState(true);
  const [syncStatus, setSyncStatus] = useState('idle');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStorageInfo();
    
    // Listen for network status changes
    const unsubscribe = offlineSyncService.onNetworkStatusChange((online) => {
      setIsOnline(online);
    });

    return unsubscribe;
  }, []);

  const loadStorageInfo = async () => {
    try {
      const keys = await StorageService.getAllKeys();
      const data: any = {};
      
      for (const key of keys) {
        const value = await StorageService.get(key);
        data[key] = value;
      }
      
      setStorageData(data);
    } catch (error) {
      console.error('Error loading storage info:', error);
    }
  };

  const clearStorage = async () => {
    try {
      setLoading(true);
      await StorageService.clear();
      await localDatabaseService.clearCache();
      setStorageData({});
    } catch (error) {
      console.error('Error clearing storage:', error);
    } finally {
      setLoading(false);
    }
  };

  const forcSync = async () => {
    try {
      setSyncStatus('syncing');
      await offlineSyncService.forcSync();
      setSyncStatus('completed');
      setTimeout(() => setSyncStatus('idle'), 2000);
    } catch (error) {
      console.error('Error forcing sync:', error);
      setSyncStatus('error');
      setTimeout(() => setSyncStatus('idle'), 2000);
    }
  };

  const getSyncStatusColor = () => {
    switch (syncStatus) {
      case 'syncing': return COLORS.warning;
      case 'completed': return COLORS.success;
      case 'error': return COLORS.error;
      default: return COLORS.neutral[500];
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Storage & Sync Info</Text>
        {onClose && (
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeText}>×</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Network Status */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            {isOnline ? (
              <Wifi size={20} color={COLORS.success} />
            ) : (
              <WifiOff size={20} color={COLORS.error} />
            )}
            <Text style={styles.sectionTitle}>
              Network Status: {isOnline ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>

        {/* Sync Status */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <RefreshCw size={20} color={getSyncStatusColor()} />
            <Text style={styles.sectionTitle}>
              Sync Status: {syncStatus}
            </Text>
          </View>
          <Button
            title="Force Sync"
            onPress={forcSync}
            variant="outline"
            size="sm"
            loading={syncStatus === 'syncing'}
            disabled={!isOnline}
          />
        </View>

        {/* Storage Data */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Database size={20} color={COLORS.primary[500]} />
            <Text style={styles.sectionTitle}>Local Storage</Text>
          </View>
          
          {Object.keys(storageData).length === 0 ? (
            <Text style={styles.emptyText}>No data in storage</Text>
          ) : (
            Object.entries(storageData).map(([key, value]) => (
              <View key={key} style={styles.storageItem}>
                <Text style={styles.storageKey}>{key}</Text>
                <Text style={styles.storageValue} numberOfLines={3}>
                  {typeof value === 'object' 
                    ? JSON.stringify(value, null, 2) 
                    : String(value)
                  }
                </Text>
              </View>
            ))
          )}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Button
            title="Refresh Data"
            onPress={loadStorageInfo}
            variant="outline"
            size="md"
          />
          <Button
            title="Clear Storage"
            onPress={clearStorage}
            variant="outline"
            size="md"
            loading={loading}
            style={styles.dangerButton}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  closeButton: {
    padding: SPACING.sm,
  },
  closeText: {
    fontSize: 24,
    color: COLORS.neutral[600],
  },
  content: {
    flex: 1,
    padding: SPACING.lg,
  },
  section: {
    marginBottom: SPACING.lg,
    padding: SPACING.md,
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
    marginLeft: SPACING.sm,
  },
  emptyText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    fontStyle: 'italic',
  },
  storageItem: {
    marginBottom: SPACING.md,
    padding: SPACING.sm,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  storageKey: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.primary[600],
    marginBottom: SPACING.xs,
  },
  storageValue: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    backgroundColor: COLORS.neutral[100],
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
  },
  actions: {
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  dangerButton: {
    borderColor: COLORS.error,
  },
});

export { StorageInfo }