import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { PushNotificationService } from '@/services/notifications/PushNotificationService';
import { Bell, BellOff } from 'lucide-react-native';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';

export default function PushNotificationSettings() {
  const { currentUser } = useGlobalState();
  const [enabled, setEnabled] = useState(true);
  const [permissionStatus, setPermissionStatus] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');

  useEffect(() => {
    if (currentUser) {
      gun
        .get('onx_users')
        .get(currentUser.username)
        .get('notificationsEnabled')
        .once(value => {
          if (value !== undefined) {
            setEnabled(value !== false);
          }
        });
    }
    checkPermission();
  }, [currentUser]);

  const checkPermission = async () => {
    if (Platform.OS === 'web') {
      const status = await PushNotificationService.requestPermission();
      setPermissionStatus(status);
    } else {
      const Notifications = await import('expo-notifications');
      const { status } = await Notifications.getPermissionsAsync();
      setPermissionStatus(status);
    }
  };

  const requestPermission = async () => {
    if (Platform.OS === 'web') {
      const status = await PushNotificationService.requestPermission();
      setPermissionStatus(status);
      return status;
    } else {
      const Notifications = await import('expo-notifications');
      const { status } = await Notifications.requestPermissionsAsync();
      setPermissionStatus(status);
      return status;
    }
  };

  const toggle = async (value: boolean) => {
    setEnabled(value);
    if (currentUser) {
      gun
        .get('onx_users')
        .get(currentUser.username)
        .get('notificationsEnabled')
        .put(value);
    }
    if (value) {
      const status = await requestPermission();
      if (
        Platform.OS === 'web' &&
        status === 'granted' &&
        currentUser &&
        process.env.WEB_PUSH_PUBLIC_KEY
      ) {
        await PushNotificationService.subscribe(
          currentUser.username,
          process.env.WEB_PUSH_PUBLIC_KEY
        );
      }
    } else if (Platform.OS === 'web' && currentUser) {
      await PushNotificationService.removeSubscription(currentUser.username);
    }
  };

  const permissionLabel = () => {
    switch (permissionStatus) {
      case 'granted':
        return 'Granted';
      case 'denied':
        return 'Denied';
      default:
        return 'Undetermined';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Bell size={20} color={COLORS.primary[500]} />
        <Text style={styles.title}>Push Notifications</Text>
      </View>

      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Text style={styles.settingLabel}>Enable Push Notifications</Text>
          <Text style={styles.settingDescription}>Permission: {permissionLabel()}</Text>
        </View>
        <Switch
          value={enabled}
          onValueChange={toggle}
          trackColor={{ false: COLORS.neutral[200], true: COLORS.primary[500] }}
          thumbColor={COLORS.white}
        />
      </View>

      {permissionStatus !== 'granted' && (
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <BellOff size={16} color={COLORS.white} />
          <Text style={styles.permissionButtonText}>Request Permission</Text>
        </TouchableOpacity>
      )}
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
  permissionButton: {
    marginTop: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary[500],
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.sm,
  },
  permissionButtonText: {
    color: COLORS.white,
    fontFamily: 'Inter-Bold',
    marginLeft: SPACING.xs,
  },
});
