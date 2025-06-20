import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import LanguageSwitcher from '@/components/ui/LanguageSwitcher';
import { useAuth } from '@/hooks';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import i18n from '@/i18n';
import { useLanguage } from '@/contexts/LanguageContext';

export default function SignupScreen() {
  const { signup } = useAuth();
  const [formData, setFormData] = useState<{
    username: string;
    password: string;
    confirmPassword: string;
    fullName: string;
  }>({
    username: '',
    password: '',
    confirmPassword: '',
    fullName: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  // Subscribe to language changes for live translation updates
  useLanguage();

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear field error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = i18n.t('errors.fullNameRequired');
    }

    if (!formData.username.trim()) {
      newErrors.username = i18n.t('errors.usernameRequired');
    } else if (!/^[a-zA-Z0-9_]{3,20}$/.test(formData.username.trim())) {
      newErrors.username = i18n.t('errors.usernameInvalid');
    }

    if (!formData.password) {
      newErrors.password = i18n.t('errors.passwordRequired');
    } else if (formData.password.length < 6) {
      newErrors.password = i18n.t('errors.passwordTooShort');
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = i18n.t('errors.passwordsNoMatch');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignup = async () => {
    if (!validateForm()) return;

    setLoading(true);

    try {
      const result = await signup(
        formData.username.trim(),
        formData.password,
        formData.fullName.trim(),
      );

      if (result.success) {
        router.replace('/(tabs)');
      } else {
        const errorMsg = result.error ?? i18n.t('errors.signupFailed');
        setErrors({ general: errorMsg });
      }
    } catch (error) {
      setErrors({ general: i18n.t('errors.unexpected') });
    } finally {
      setLoading(false);
    }
  };

  return (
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
            <Text style={styles.logo}>{i18n.t('appName')}</Text>
            <Text style={styles.subtitle}>{i18n.t('signup.join')}</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.title}>{i18n.t('signup.createAccount')}</Text>
            <Text style={styles.description}>
              {i18n.t('signup.description')}
            </Text>

            {errors.general && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{errors.general}</Text>
              </View>
            )}

            <Input
              label={i18n.t('signup.fullName')}
              value={formData.fullName}
              onChangeText={(value) => updateFormData('fullName', value)}
              placeholder={i18n.t('signup.fullName')}
              error={errors.fullName}
            />

            <Input
              label={i18n.t('signup.username')}
              value={formData.username}
              onChangeText={(value) => updateFormData('username', value)}
              placeholder={i18n.t('signup.username')}
              autoCapitalize="none"
              error={errors.username}
            />

            <Input
              label={i18n.t('signup.password')}
              value={formData.password}
              onChangeText={(value) => updateFormData('password', value)}
              placeholder={i18n.t('signup.password')}
              secureTextEntry
              error={errors.password}
            />

            <Input
              label={i18n.t('signup.confirmPassword')}
              value={formData.confirmPassword}
              onChangeText={(value) => updateFormData('confirmPassword', value)}
              placeholder={i18n.t('signup.confirmPassword')}
              secureTextEntry
              error={errors.confirmPassword}
            />

            <Button
              title={i18n.t('signup.create')}
              onPress={handleSignup}
              loading={loading}
              style={styles.signupButton}
            />

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                {i18n.t('signup.hasAccount')}{' '}
              </Text>
              <Link href="/(auth)/login" style={styles.link}>
                <Text style={styles.linkText}>{i18n.t('signup.signIn')}</Text>
              </Link>
            </View>
            <View style={styles.languageSwitcher}>
              <LanguageSwitcher />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    marginBottom: SPACING.xl,
  },
  logo: {
    fontSize: 36,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.primary[500],
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    textAlign: 'center',
  },
  form: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
    borderColor: COLORS.neutral[100],
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  description: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginBottom: SPACING.lg,
  },
  errorContainer: {
    backgroundColor: COLORS.error + '20',
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.md,
  },
  errorText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.error,
    textAlign: 'center',
  },
  signupButton: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.primary[500],
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  footerText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  link: {
    marginLeft: 4,
  },
  linkText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
  },
  languageSwitcher: {
    marginTop: SPACING.lg,
    alignItems: 'center',
  },
});
