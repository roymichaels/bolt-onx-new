import React from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { Store } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { useSettings } from '@/contexts/SettingsContext';

export default function VendorSettings() {
  const { vendorSettings, updateVendorSetting } = useSettings();
  if (!vendorSettings) return null;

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
          value={vendorSettings.acceptOrders}
          onValueChange={v => updateVendorSetting('acceptOrders', v)}
          trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
          thumbColor={COLORS.white}
        />
      </View>

      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Text style={styles.settingLabel}>Enable Customer Chat</Text>
        </View>
        <Switch
          value={vendorSettings.enableChat}
          onValueChange={v => updateVendorSetting('enableChat', v)}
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
