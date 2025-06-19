import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { Store } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { useGlobalState } from '@/hooks/useGlobalState';
import { VendorSettings as VendorSettingsType } from '@/types/settings';
import { VendorSettingsService } from '@/services/VendorSettingsService';

export default function VendorSettings() {
  const { currentUser } = useGlobalState();
  const [settings, setSettings] = useState<VendorSettingsType>({
    acceptOrders: true,
    enableChat: true,
  });

  useEffect(() => {
    if (!currentUser) return;
    VendorSettingsService.getSettings(currentUser.username).then(data => {
      if (data) setSettings(data);
    });
  }, [currentUser]);

  const update = (key: keyof VendorSettingsType, value: boolean) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    if (currentUser) {
      VendorSettingsService.saveSettings(currentUser.username, { ...settings, [key]: value });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Store size={20} color={COLORS.primary[500]} />
        <Text style={styles.title}>Vendor Settings</Text>
      </View>

      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Text style={styles.settingLabel}>Accept Orders</Text>
        </View>
        <Switch
          value={settings.acceptOrders}
          onValueChange={v => update('acceptOrders', v)}
          trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
          thumbColor={COLORS.white}
        />
      </View>

      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Text style={styles.settingLabel}>Enable Customer Chat</Text>
        </View>
        <Switch
          value={settings.enableChat}
          onValueChange={v => update('enableChat', v)}
          trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
          thumbColor={COLORS.white}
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
    marginBottom: SPACING.lg,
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
    color: COLORS.neutral[600],
    marginLeft: SPACING.sm,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  settingInfo: { flex: 1, marginRight: SPACING.md },
  settingLabel: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
});
