import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, ScrollView, TextInput, Alert, Platform } from 'react-native';
import i18n from '@/i18n';
import { Settings, Bell, Lock, MessageCircle } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import Button from '@/components/ui/Button';
import FrostedCard from '@/components/ui/FrostedCard';
import { SystemSettingsService } from '@/services/SystemSettingsService';
import { SystemSettings as SystemSettingsType } from '@/types/settings';
import { useSettings } from '@/contexts/SettingsContext';

const SystemSettings = () => {
  const { systemSettings, updateSystemSetting } = useSettings();
  if (!systemSettings) return null;

  const saveSettings = async () => {
    try {
      await SystemSettingsService.saveSettings(systemSettings);
      Alert.alert(
        i18n.t('general.success'),
        i18n.t('systemSettings.saveSuccess')
      );
    } catch (err) {
      Alert.alert(
        i18n.t('general.error'),
        i18n.t('systemSettings.saveFailed')
      );
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>System Settings</Text>
        <Text style={styles.subtitle}>Configure platform settings and preferences</Text>
      </View>

      {/* Notification Settings */}
      <FrostedCard style={styles.section}>
        <View style={styles.sectionHeader}>
          <Bell size={20} color={COLORS.primary[500]} />
          <Text style={styles.sectionTitle}>Notification Settings</Text>
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Push Notifications</Text>
            <Text style={styles.settingDescription}>Enable push notifications for all users</Text>
          </View>
          <Switch
            value={systemSettings.enablePushNotifications}
            onValueChange={(value) => updateSystemSetting('enablePushNotifications', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
        
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>New User Notifications</Text>
            <Text style={styles.settingDescription}>Notify admins when new users register</Text>
          </View>
          <Switch
            value={systemSettings.notifyNewUsers}
            onValueChange={(value) => updateSystemSetting('notifyNewUsers', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Content Report Notifications</Text>
            <Text style={styles.settingDescription}>Notify admins when content is reported</Text>
          </View>
          <Switch
            value={systemSettings.notifyReports}
            onValueChange={(value) => updateSystemSetting('notifyReports', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
      </FrostedCard>

      {/* Privacy Settings */}
      <FrostedCard style={styles.section}>
        <View style={styles.sectionHeader}>
          <Lock size={20} color={COLORS.primary[500]} />
          <Text style={styles.sectionTitle}>Privacy Settings</Text>
        </View>
        
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Allow Public Profiles</Text>
            <Text style={styles.settingDescription}>Profiles can be viewed without logging in</Text>
          </View>
          <Switch
            value={systemSettings.allowPublicProfiles}
            onValueChange={(value) => updateSystemSetting('allowPublicProfiles', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Allow User Searching</Text>
            <Text style={styles.settingDescription}>Users can search for other users</Text>
          </View>
          <Switch
            value={systemSettings.allowUserSearching}
            onValueChange={(value) => updateSystemSetting('allowUserSearching', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
      </FrostedCard>

      {/* Content Settings */}
      <FrostedCard style={styles.section}>
        <View style={styles.sectionHeader}>
          <MessageCircle size={20} color={COLORS.primary[500]} />
          <Text style={styles.sectionTitle}>Content Settings</Text>
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Allow Explicit Content</Text>
            <Text style={styles.settingDescription}>Allow posting of adult or explicit content</Text>
          </View>
          <Switch
            value={systemSettings.allowExplicitContent}
            onValueChange={(value) => updateSystemSetting('allowExplicitContent', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Require Content Approval</Text>
            <Text style={styles.settingDescription}>All posts require admin approval</Text>
          </View>
          <Switch
            value={systemSettings.requireContentApproval}
            onValueChange={(value) => updateSystemSetting('requireContentApproval', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Max Images Per Post</Text>
            <Text style={styles.settingDescription}>Maximum number of images allowed in a post</Text>
          </View>
          <TextInput
            style={styles.settingInput}
            value={systemSettings.maxImagesPerPost.toString()}
            onChangeText={(value) => updateSystemSetting('maxImagesPerPost', parseInt(value) || 0)}
            keyboardType="number-pad"
          />
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Max Characters Per Post</Text>
            <Text style={styles.settingDescription}>Maximum number of characters allowed in a post</Text>
          </View>
          <TextInput
            style={styles.settingInput}
            value={systemSettings.maxCharactersPerPost.toString()}
            onChangeText={(value) => updateSystemSetting('maxCharactersPerPost', parseInt(value) || 0)}
            keyboardType="number-pad"
          />
        </View>
      </FrostedCard>

      {/* System Settings */}
      <FrostedCard style={styles.section}>
        <View style={styles.sectionHeader}>
          <Settings size={20} color={COLORS.primary[500]} />
          <Text style={styles.sectionTitle}>System Settings</Text>
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Maintenance Mode</Text>
            <Text style={styles.settingDescription}>Put the platform in maintenance mode</Text>
          </View>
          <Switch
            value={systemSettings.maintenanceMode}
            onValueChange={(value) => updateSystemSetting('maintenanceMode', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Dark Mode</Text>
            <Text style={styles.settingDescription}>Enable dark mode for all users</Text>
          </View>
          <Switch
            value={systemSettings.darkMode}
            onValueChange={(value) => updateSystemSetting('darkMode', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Debug Mode</Text>
            <Text style={styles.settingDescription}>Enable debug logging and tools</Text>
          </View>
          <Switch
            value={systemSettings.debugMode}
            onValueChange={(value) => updateSystemSetting('debugMode', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Analytics</Text>
            <Text style={styles.settingDescription}>Collect anonymous usage data</Text>
          </View>
          <Switch
            value={systemSettings.analyticsEnabled}
            onValueChange={(value) => updateSystemSetting('analyticsEnabled', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
      </FrostedCard>

      <Button
        title="Save Settings"
        onPress={saveSettings}
        style={styles.saveButton}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    marginBottom: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  section: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  sectionTitle: {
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
  settingInfo: {
    flex: 1,
    marginRight: SPACING.md,
  },
  settingLabel: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  settingDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  settingInput: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    minWidth: 60,
    textAlign: 'center',
  },
  saveButton: {
    marginBottom: SPACING.xl,
  },
});

export default SystemSettings;