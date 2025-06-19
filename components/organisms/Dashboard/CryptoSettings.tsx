import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MainTemplate } from '@/components/templates/MainTemplate/MainTemplate';
import FrostedCard from '@/components/ui/FrostedCard';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS, HEADER_GRADIENT } from '@/utils/constants';
import Button from '@/components/ui/Button';
import { CryptoPaymentService, CryptoSettings as CryptoSettingsType } from '@/services/payments/CryptoPaymentService';

export default function CryptoSettings() {
  const [settings, setSettings] = useState<CryptoSettingsType>({ address: '', network: '' });

  useEffect(() => {
    CryptoPaymentService.getSettings().then((data) => {
      if (data) setSettings(data);
    });
  }, []);

  const update = (key: keyof CryptoSettingsType, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const save = async () => {
    await CryptoPaymentService.saveSettings(settings);
  };

  return (
    <MainTemplate>
      <ScrollView style={styles.container}>
        <LinearGradient colors={HEADER_GRADIENT} style={styles.header}>
          <Text style={styles.title}>Crypto Payment Settings</Text>
          <Text style={styles.subtitle}>Configure address and network for payments</Text>
        </LinearGradient>

      <FrostedCard style={styles.section}>
        <Text style={styles.label}>Payment Address</Text>
        <TextInput
          style={styles.input}
          value={settings.address}
          onChangeText={(v) => update('address', v)}
          placeholder="Enter crypto address"
          placeholderTextColor={COLORS.neutral[300]}
        />
      </FrostedCard>

      <FrostedCard style={styles.section}>
        <Text style={styles.label}>Network</Text>
        <TextInput
          style={styles.input}
          value={settings.network}
          onChangeText={(v) => update('network', v)}
          placeholder="e.g. Bitcoin, Ethereum"
          placeholderTextColor={COLORS.neutral[300]}
        />
      </FrostedCard>

      {settings.qrCode ? <Image source={{ uri: settings.qrCode }} style={styles.qr} /> : null}

      <Button title="Save Settings" onPress={save} style={styles.saveButton} />
    </ScrollView>
    </MainTemplate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: SPACING.lg },
  title: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  subtitle: { fontSize: FONT_SIZES.md, fontFamily: 'Inter-Regular', color: COLORS.neutral[300] },
  section: { marginBottom: SPACING.md },
  label: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  input: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[600],
  },
  qr: { width: 200, height: 200, alignSelf: 'center', marginVertical: SPACING.lg },
  saveButton: { alignSelf: 'flex-start', ...SHADOWS.sm },
});
