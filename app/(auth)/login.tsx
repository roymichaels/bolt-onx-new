import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Image } from 'react-native';
import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import LanguageSwitcher from '@/components/ui/LanguageSwitcher';
import { AuthService } from '@/services/auth';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import i18n from '@/i18n';
import { useLanguage } from '@/contexts/LanguageContext';

export default function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ username?: string; password?: string; general?: string }>({});
  // Use language from context so this screen re-renders on language change
  useLanguage();

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleLogin();
  };

  const validateForm = () => {
    const newErrors: { username?: string; password?: string } = {};

    if (!username.trim()) {
      newErrors.username = i18n.t('errors.usernameRequired');
    }

    if (!password) {
      newErrors.password = i18n.t('errors.passwordRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateForm()) return;

    setErrors({});
    setLoading(true);

    try {
      const result = await AuthService.login(username.trim(), password);
      
      if (result.success) {
        router.replace('/(tabs)');
      } else {
        setErrors({ general: result.error });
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
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.logo}>{i18n.t('appName')}</Text>
            <Text style={styles.subtitle}>{i18n.t('login.connect')}</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.title}>{i18n.t('login.welcome')}</Text>
            <Text style={styles.description}>{i18n.t('login.description')}</Text>

            {errors.general && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{errors.general}</Text>
              </View>
            )}

            {Platform.OS === 'web' ? (
              <form onSubmit={handleFormSubmit} style={{ display: 'flex', width: '100%' }}>
                <Input
                  label={i18n.t('login.username')}
                  value={username}
                  onChangeText={setUsername}
                  placeholder={i18n.t('login.username')}
                  autoCapitalize="none"
                  error={errors.username}
                />

                <Input
                  label={i18n.t('login.password')}
                  value={password}
                  onChangeText={setPassword}
                  placeholder={i18n.t('login.password')}
                  secureTextEntry
                  error={errors.password}
                />

                <Button
                  title={i18n.t('login.signIn')}
                  onPress={handleLogin}
                  loading={loading}
                  style={styles.loginButton}
                />
              </form>
            ) : (
              <>
                <Input
                  label={i18n.t('login.username')}
                  value={username}
                  onChangeText={setUsername}
                  placeholder={i18n.t('login.username')}
                  autoCapitalize="none"
                  error={errors.username}
                />

                <Input
                  label={i18n.t('login.password')}
                  value={password}
                  onChangeText={setPassword}
                  placeholder={i18n.t('login.password')}
                  secureTextEntry
                  error={errors.password}
                />

                <Button
                  title={i18n.t('login.signIn')}
                  onPress={handleLogin}
                  loading={loading}
                  style={styles.loginButton}
                />
              </>
            )}

            <View style={styles.footer}>
              <Text style={styles.footerText}>{i18n.t('login.noAccount')} </Text>
              <Link href="/(auth)/signup" style={styles.link}>
                <Text style={styles.linkText}>{i18n.t('login.signUp')}</Text>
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
    marginBottom: SPACING.xxl,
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
  webForm: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
  },
  loginButton: {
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
