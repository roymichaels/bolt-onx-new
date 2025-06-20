import React from 'react';
import { ScrollView } from 'react-native';
import { useGlobalState } from '@/hooks/useGlobalState';
import NotificationPreferences from '@/components/organisms/Settings/NotificationPreferences';
import SystemSettings from '@/components/organisms/Dashboard/SystemSettings';
import CryptoSettings from '@/components/organisms/Dashboard/CryptoSettings';
import VendorSettings from '@/components/organisms/Dashboard/VendorSettings';
import DriverSettings from '@/components/organisms/Dashboard/DriverSettings';
import { useSettings } from '@/contexts/SettingsContext';
import { isAdminOrAbove } from '@/utils/helpers';
import { UserRole } from '@/types';

export default function RoleSettings() {
  const { currentUser } = useGlobalState();
  const { vendorSettings, driverSettings, notificationSettings } = useSettings();
  if (!currentUser) return null;
  const role = (currentUser.role || UserRole.Client) as UserRole;
  const isVendor = role === UserRole.Vendor || role.includes('vendor');
  const isDriver = role.includes('driver');

  return (
    <ScrollView>
      {notificationSettings && <NotificationPreferences />}
      {isVendor && vendorSettings && <VendorSettings />}
      {isDriver && driverSettings && <DriverSettings />}
      {isAdminOrAbove(role) && (
        <>
          <SystemSettings />
          <CryptoSettings />
        </>
      )}
    </ScrollView>
  );
}
