import React, { createContext, useContext, useEffect, useState } from 'react';
import { useGlobalState } from '@/hooks/useGlobalState';
import {
  VendorSettings,
  DriverSettings,
  NotificationSettings,
  SystemSettings,
  PrivacySettings,
} from '@/types/settings';
import { VendorSettingsService } from '@/services/VendorSettingsService';
import { DriverSettingsService } from '@/services/DriverSettingsService';
import { UserSettingsService } from '@/services/UserSettingsService';
import { SystemSettingsService } from '@/services/SystemSettingsService';
import {
  CryptoPaymentService,
  CryptoSettings,
} from '@/services/payments/CryptoPaymentService';
import { PrivacySettingsService } from '@/services/PrivacySettingsService';

interface SettingsContextProps {
  vendorSettings: VendorSettings | null;
  driverSettings: DriverSettings | null;
  notificationSettings: NotificationSettings | null;
  systemSettings: SystemSettings | null;
  cryptoSettings: CryptoSettings | null;
  privacySettings: PrivacySettings | null;
  updatePrivacySetting: (
    key: keyof PrivacySettings,
    value: boolean
  ) => Promise<void>;
  updateVendorSetting: (
    key: keyof VendorSettings,
    value: boolean
  ) => Promise<void>;
  updateDriverSetting: (
    key: keyof DriverSettings,
    value: boolean
  ) => Promise<void>;
  updateNotificationSetting: (
    key: keyof NotificationSettings,
    value: any
  ) => Promise<void>;
  updateSystemSetting: (key: keyof SystemSettings, value: any) => Promise<void>;
  updateCryptoSetting: (
    key: keyof CryptoSettings,
    value: string
  ) => Promise<void>;
}

const SettingsContext = createContext<SettingsContextProps>({
  vendorSettings: null,
  driverSettings: null,
  notificationSettings: null,
  systemSettings: null,
  cryptoSettings: null,
  privacySettings: null,
  updatePrivacySetting: async () => {},
  updateVendorSetting: async () => {},
  updateDriverSetting: async () => {},
  updateNotificationSetting: async () => {},
  updateSystemSetting: async () => {},
  updateCryptoSetting: async () => {},
});

export const SettingsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { currentUser } = useGlobalState();
  const [vendorSettings, setVendorSettings] = useState<VendorSettings | null>(
    null
  );
  const [driverSettings, setDriverSettings] = useState<DriverSettings | null>(
    null
  );
  const [notificationSettings, setNotificationSettings] =
    useState<NotificationSettings | null>(null);
  const [systemSettings, setSystemSettings] = useState<SystemSettings | null>(
    null
  );
  const [cryptoSettings, setCryptoSettings] = useState<CryptoSettings | null>(
    null
  );
  const [privacySettings, setPrivacySettings] =
    useState<PrivacySettings | null>(null);

  // Load settings on mount/currentUser change
  useEffect(() => {
    if (!currentUser) return;
    VendorSettingsService.getSettings(currentUser.username).then((data) => {
      if (data) setVendorSettings(data);
    });
    DriverSettingsService.getSettings(currentUser.username).then((data) => {
      if (data) setDriverSettings(data);
    });
    UserSettingsService.getNotificationSettings(currentUser.username).then(
      (data) => {
        if (data) setNotificationSettings(data);
      }
    );
    PrivacySettingsService.getSettings(currentUser.username).then((data) => {
      if (data) setPrivacySettings(data);
    });
  }, [currentUser]);

  useEffect(() => {
    SystemSettingsService.getSettings().then((data) => {
      if (data) setSystemSettings(data);
    });
    CryptoPaymentService.getSettings().then((data) => {
      if (data) setCryptoSettings(data);
    });
  }, []);

  const updateVendorSetting = async (
    key: keyof VendorSettings,
    value: boolean
  ) => {
    setVendorSettings((prev) => {
      const updated = {
        ...(prev || { acceptOrders: true, enableChat: true }),
        [key]: value,
      };
      if (currentUser) {
        VendorSettingsService.saveSettings(currentUser.username, updated);
      }
      return updated;
    });
  };

  const updateDriverSetting = async (
    key: keyof DriverSettings,
    value: boolean
  ) => {
    setDriverSettings((prev) => {
      const updated = {
        ...(prev || { isAvailable: true, autoAcceptDeliveries: false }),
        [key]: value,
      };
      if (currentUser) {
        DriverSettingsService.saveSettings(currentUser.username, updated);
      }
      return updated;
    });
  };

  const updateNotificationSetting = async (
    key: keyof NotificationSettings,
    value: any
  ) => {
    setNotificationSettings((prev) => {
      const updated = {
        ...(prev || { push: true, email: true, inApp: true }),
        [key]: value,
      } as NotificationSettings;
      if (currentUser) {
        UserSettingsService.saveNotificationSettings(
          currentUser.username,
          updated
        );
      }
      return updated;
    });
  };

  const updateSystemSetting = async (key: keyof SystemSettings, value: any) => {
    setSystemSettings((prev) => {
      const base: SystemSettings = prev || {
        enablePushNotifications: true,
        notifyNewUsers: true,
        notifyReports: true,
        allowPublicProfiles: true,
        allowUserSearching: true,
        allowExplicitContent: false,
        requireContentApproval: false,
        maxImagesPerPost: 10,
        maxCharactersPerPost: 500,
        maintenanceMode: false,
        darkMode: false,
        debugMode: false,
        analyticsEnabled: true,
      };
      const updated = { ...base, [key]: value };
      SystemSettingsService.saveSettings(updated);
      return updated;
    });
  };

  const updateCryptoSetting = async (
    key: keyof CryptoSettings,
    value: string
  ) => {
    setCryptoSettings((prev) => {
      const updated = {
        ...(prev || { address: '', network: '' }),
        [key]: value,
      };
      CryptoPaymentService.saveSettings(updated);
      return updated;
    });
  };

  const updatePrivacySetting = async (
    key: keyof PrivacySettings,
    value: boolean
  ) => {
    setPrivacySettings((prev) => {
      const updated = {
        ...(prev || {
          showOnlineStatus: true,
          showLastSeen: true,
          showAvatar: true,
        }),
        [key]: value,
      };
      if (currentUser) {
        PrivacySettingsService.saveSettings(currentUser.username, updated);
      }
      return updated;
    });
  };

  return (
    <SettingsContext.Provider
      value={{
        vendorSettings,
        driverSettings,
        notificationSettings,
        systemSettings,
        cryptoSettings,
        privacySettings,
        updateVendorSetting,
        updateDriverSetting,
        updateNotificationSetting,
        updateSystemSetting,
        updateCryptoSetting,
        updatePrivacySetting,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
