import React, { useState } from 'react';
import { View, StyleSheet, Image, DimensionValue } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Button from '@/components/ui/Button';
import { COLORS } from '@/utils/constants';
import { isValidColor } from '@/styles/utils';

interface BrandingOptions {
  logo?: string;
  primaryColor?: string;
  themeColor?: string;
  backgroundColor?: string;
}

export interface SectionOptions {
  header?: boolean;
  footer?: React.ReactNode;
  checkout?: boolean;
}

interface BusinessTemplateProps {
  children: React.ReactNode;
  branding?: BrandingOptions;
  sections?: SectionOptions;
  onCheckout?: () => void;
}

export function BusinessTemplate({
  children,
  branding = {},
  sections = {},
  onCheckout,
}: BusinessTemplateProps) {
  const primary =
    (branding.themeColor && isValidColor(branding.themeColor)
      ? branding.themeColor
      : undefined) ||
    (branding.primaryColor && isValidColor(branding.primaryColor)
      ? branding.primaryColor
      : COLORS.primary[500]);
  const background =
    branding.backgroundColor && isValidColor(branding.backgroundColor)
      ? branding.backgroundColor
      : COLORS.neutral[50];
  const [checkoutVisible, setCheckoutVisible] = useState(false);

  const handleCheckout = () => {
    if (onCheckout) onCheckout();
    setCheckoutVisible(true);
  };

  return (
    <LinearGradient
      colors={['transparent', background] as const}
      style={styles.gradient}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: background }]}>
        {sections.header && (
          <View style={styles.header}>
            {branding.logo ? (
              <Image source={{ uri: branding.logo }} style={styles.logo} />
            ) : null}
          </View>
        )}
        <View style={styles.content}>{children}</View>
        {sections.checkout && (
          <View style={styles.checkoutBar}>
            <Button
              title="Checkout"
              onPress={handleCheckout}
              style={{ backgroundColor: primary }}
            />
          </View>
        )}
        {sections.footer}
      </SafeAreaView>
      {checkoutVisible && (
        <View style={styles.overlay}>
          <View style={styles.whiteLabelCheckout}>
            <Button
              title="Close"
              onPress={() => setCheckoutVisible(false)}
              variant="ghost"
            />
          </View>
        </View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  container: { flex: 1 },
  content: { flex: 1 },
  header: { alignItems: 'center', padding: 16 },
  logo: { width: 80, height: 80, borderRadius: 40, marginBottom: 16 },
  checkoutBar: {
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.neutral[200],
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.black + '66',
  },
  whiteLabelCheckout: {
    width: '90%' as DimensionValue,
    padding: 24,
    borderRadius: 12,
    backgroundColor: COLORS.white,
  },
});
