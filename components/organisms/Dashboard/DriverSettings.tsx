import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { Truck } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { useGlobalState } from '@/hooks/useGlobalState';
import { DriverSettings as DriverSettingsType } from '@/types/settings';
import { DriverSettingsService } from '@/services/DriverSettingsService';

export default function DriverSettings() {
  const { currentUser } = useGlobalState();
  const [settings, setSettings] = useState<DriverSettingsType>({
    isAvailable: true,
    autoAcceptDeliveries: false,
  });

  useEffect(() => {
    if (!currentUser) return;
    DriverSettingsService.getSettings(currentUser.username).then(data => {
      if (data) setSettings(data);
    });
  }, [currentUser]);

  const update = (key: keyof DriverSettingsType, value: boolean) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    if (currentUser) {
      DriverSettingsService.saveSettings(currentUser.username, { ...settings, [key]: value });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Truck size={20} color={COLORS.primary[500]} />
        <Text style={styles.title}>Driver Settings</Text>
      </View>

      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Text style={styles.settingLabel}>Available for Deliveries</Text>
        </View>
        <Switch
          value={settings.isAvailable}
          onValueChange={v => update('isAvailable', v)}
          trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
          thumbColor={COLORS.white}
        />
      </View>

      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Text style={styles.settingLabel}>Auto-Accept Assignments</Text>
        </View>
        <Switch
          value={settings.autoAcceptDeliveries}
          onValueChange={v => update('autoAcceptDeliveries', v)}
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
