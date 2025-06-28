import React from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '@/components/atoms/Text/Text';
import { Container } from '@/components/atoms/Container/Container';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import i18n from '@/i18n';

interface AuthTemplateProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}

export function AuthTemplate({ children, title, subtitle }: AuthTemplateProps) {
  return (
    <LinearGradient
      colors={['transparent', COLORS.neutral[100]] as const}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.header}>
              <Text variant="h1" weight="bold" color={COLORS.primary[500]} align="center">
                {i18n.t('appName')}
              </Text>
              <Text variant="body" color={COLORS.neutral[600]} align="center">
                Connect with like-minded people
              </Text>
            </View>

          <Container style={styles.form} backgroundColor={COLORS.white} padding="lg">
            <Text variant="h2" weight="bold" style={styles.title}>
              {title}
            </Text>
            <Text variant="body" color={COLORS.neutral[600]} style={styles.subtitle}>
              {subtitle}
            </Text>
            
            {children}
          </Container>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xxl,
  },
  form: {
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.md,
  },
  title: {
    marginBottom: SPACING.xs,
  },
  subtitle: {
    marginBottom: SPACING.lg,
  },
});