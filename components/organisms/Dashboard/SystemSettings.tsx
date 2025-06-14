import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, ScrollView, TextInput, Alert, Platform } from 'react-native';
import { Settings, Bell, Lock, Globe, Moon, Sun, Save, MessageCircle } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import Button from '@/components/ui/Button';

const SystemSettings = () => {
  const [settings, setSettings] = useState({
    // Notification Settings
    enablePushNotifications: true,
    enableEmailNotifications: false,
    notifyNewUsers: true,
    notifyReports: true,
    
    // Privacy Settings
    requireEmailVerification: false,
    allowPublicProfiles: true,
    allowUserSearching: true,
    
    // Content Settings
    allowExplicitContent: false,
    requireContentApproval: false,
    maxImagesPerPost: 10,
    maxCharactersPerPost: 500,
    
    // System Settings
    maintenanceMode: false,
    darkMode: false,
    debugMode: false,
    analyticsEnabled: true,
  });

  const updateSetting = (key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const saveSettings = () => {
    // In a real app, this would save to a database or configuration service
    Alert.alert('Success', 'Settings saved successfully');
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>System Settings</Text>
        <Text style={styles.subtitle}>Configure platform settings and preferences</Text>
      </View>

      {/* Notification Settings */}
      <View style={styles.section}>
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
            value={settings.enablePushNotifications}
            onValueChange={(value) => updateSetting('enablePushNotifications', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Email Notifications</Text>
            <Text style={styles.settingDescription}>Enable email notifications for all users</Text>
          </View>
          <Switch
            value={settings.enableEmailNotifications}
            onValueChange={(value) => updateSetting('enableEmailNotifications', value)}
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
            value={settings.notifyNewUsers}
            onValueChange={(value) => updateSetting('notifyNewUsers', value)}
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
            value={settings.notifyReports}
            onValueChange={(value) => updateSetting('notifyReports', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
      </View>

      {/* Privacy Settings */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Lock size={20} color={COLORS.primary[500]} />
          <Text style={styles.sectionTitle}>Privacy Settings</Text>
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Require Email Verification</Text>
            <Text style={styles.settingDescription}>Users must verify email before using the platform</Text>
          </View>
          <Switch
            value={settings.requireEmailVerification}
            onValueChange={(value) => updateSetting('requireEmailVerification', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Allow Public Profiles</Text>
            <Text style={styles.settingDescription}>Profiles can be viewed without logging in</Text>
          </View>
          <Switch
            value={settings.allowPublicProfiles}
            onValueChange={(value) => updateSetting('allowPublicProfiles', value)}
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
            value={settings.allowUserSearching}
            onValueChange={(value) => updateSetting('allowUserSearching', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
      </View>

      {/* Content Settings */}
      <View style={styles.section}>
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
            value={settings.allowExplicitContent}
            onValueChange={(value) => updateSetting('allowExplicitContent', value)}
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
            value={settings.requireContentApproval}
            onValueChange={(value) => updateSetting('requireContentApproval', value)}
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
            value={settings.maxImagesPerPost.toString()}
            onChangeText={(value) => updateSetting('maxImagesPerPost', parseInt(value) || 0)}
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
            value={settings.maxCharactersPerPost.toString()}
            onChangeText={(value) => updateSetting('maxCharactersPerPost', parseInt(value) || 0)}
            keyboardType="number-pad"
          />
        </View>
      </View>

      {/* System Settings */}
      <View style={styles.section}>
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
            value={settings.maintenanceMode}
            onValueChange={(value) => updateSetting('maintenanceMode', value)}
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
            value={settings.darkMode}
            onValueChange={(value) => updateSetting('darkMode', value)}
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
            value={settings.debugMode}
            onValueChange={(value) => updateSetting('debugMode', value)}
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
            value={settings.analyticsEnabled}
            onValueChange={(value) => updateSetting('analyticsEnabled', value)}
            trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
            thumbColor={COLORS.white}
          />
        </View>
      </View>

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
    backgroundColor: COLORS.white,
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