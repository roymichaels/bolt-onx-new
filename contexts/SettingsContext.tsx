import React, { createContext, useContext, useEffect, useState } from 'react';
import { useGlobalState } from '@/hooks/useGlobalState';
import { VendorSettings, DriverSettings, NotificationSettings, SystemSettings } from '@/types/settings';
import { VendorSettingsService } from '@/services/VendorSettingsService';
import { DriverSettingsService } from '@/services/DriverSettingsService';
import { UserSettingsService } from '@/services/UserSettingsService';
import { SystemSettingsService } from '@/services/SystemSettingsService';
import { CryptoPaymentService, CryptoSettings } from '@/services/payments/CryptoPaymentService';

interface SettingsContextProps {
  vendorSettings: VendorSettings | null;
  driverSettings: DriverSettings | null;
  notificationSettings: NotificationSettings | null;
  systemSettings: SystemSettings | null;
  cryptoSettings: CryptoSettings | null;
  updateVendorSetting: (key: keyof VendorSettings, value: boolean) => Promise<void>;
  updateDriverSetting: (key: keyof DriverSettings, value: boolean) => Promise<void>;
  updateNotificationSetting: (key: keyof NotificationSettings, value: any) => Promise<void>;
  updateSystemSetting: (key: keyof SystemSettings, value: any) => Promise<void>;
  updateCryptoSetting: (key: keyof CryptoSettings, value: string) => Promise<void>;
}

const SettingsContext = createContext<SettingsContextProps>({
  vendorSettings: null,
  driverSettings: null,
  notificationSettings: null,
  systemSettings: null,
  cryptoSettings: null,
  updateVendorSetting: async () => {},
  updateDriverSetting: async () => {},
  updateNotificationSetting: async () => {},
  updateSystemSetting: async () => {},
  updateCryptoSetting: async () => {},
});

export const SettingsProvider = ({ children }: { children: React.ReactNode }) => {
  const { currentUser } = useGlobalState();
  const [vendorSettings, setVendorSettings] = useState<VendorSettings | null>(null);
  const [driverSettings, setDriverSettings] = useState<DriverSettings | null>(null);
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings | null>(null);
  const [systemSettings, setSystemSettings] = useState<SystemSettings | null>(null);
  const [cryptoSettings, setCryptoSettings] = useState<CryptoSettings | null>(null);

  // Load settings on mount/currentUser change
  useEffect(() => {
    if (!currentUser) return;
    VendorSettingsService.getSettings(currentUser.username).then(data => {
      if (data) setVendorSettings(data);
    });
    DriverSettingsService.getSettings(currentUser.username).then(data => {
      if (data) setDriverSettings(data);
    });
    UserSettingsService.getNotificationSettings(currentUser.username).then(data => {
      if (data) setNotificationSettings(data);
    });
  }, [currentUser]);

  useEffect(() => {
    SystemSettingsService.getSettings().then(data => {
      if (data) setSystemSettings(data);
    });
    CryptoPaymentService.getSettings().then(data => {
      if (data) setCryptoSettings(data);
    });
  }, []);

  const updateVendorSetting = async (key: keyof VendorSettings, value: boolean) => {
    setVendorSettings(prev => {
      const updated = { ...(prev || { acceptOrders: true, enableChat: true }), [key]: value };
      if (currentUser) {
        VendorSettingsService.saveSettings(currentUser.username, updated);
      }
      return updated;
    });
  };

  const updateDriverSetting = async (key: keyof DriverSettings, value: boolean) => {
    setDriverSettings(prev => {
      const updated = { ...(prev || { isAvailable: true, autoAcceptDeliveries: false }), [key]: value };
      if (currentUser) {
        DriverSettingsService.saveSettings(currentUser.username, updated);
      }
      return updated;
    });
  };

  const updateNotificationSetting = async (key: keyof NotificationSettings, value: any) => {
    setNotificationSettings(prev => {
      const updated = { ...(prev || { push: true, email: true, inApp: true }), [key]: value } as NotificationSettings;
      if (currentUser) {
        UserSettingsService.saveNotificationSettings(currentUser.username, updated);
      }
      return updated;
    });
  };

  const updateSystemSetting = async (key: keyof SystemSettings, value: any) => {
    setSystemSettings(prev => {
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

  const updateCryptoSetting = async (key: keyof CryptoSettings, value: string) => {
    setCryptoSettings(prev => {
      const updated = { ...(prev || { address: '', network: '' }), [key]: value };
      CryptoPaymentService.saveSettings(updated);
      return updated;
    });
=======
import {
  NotificationSettings,
  VendorSettings,
  DriverSettings,
  SystemSettings,
} from '@/types/settings';
import { UserSettingsService } from '@/services/UserSettingsService';
import { VendorSettingsService } from '@/services/VendorSettingsService';
import { DriverSettingsService } from '@/services/DriverSettingsService';
import { SystemSettingsService } from '@/services/SystemSettingsService';
import { useGlobalState } from '@/hooks/useGlobalState';

interface SettingsContextProps {
  userSettings: NotificationSettings | null;
  vendorSettings: VendorSettings | null;
  driverSettings: DriverSettings | null;
  systemSettings: SystemSettings | null;
  updateSetting: (
    scope: 'user' | 'vendor' | 'driver' | 'system',
    key: string,
    value: any
  ) => Promise<void>;
  refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextProps>({
  userSettings: null,
  vendorSettings: null,
  driverSettings: null,
  systemSettings: null,

  updateSetting: async (_scope: any, _key: string, _value: any) => {},
  refreshSettings: async () => {},
});

export const SettingsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { currentUser } = useGlobalState();
  const [userSettings, setUserSettings] = useState<NotificationSettings | null>(
    null
  );
  const [vendorSettings, setVendorSettings] = useState<VendorSettings | null>(
    null
  );
  const [driverSettings, setDriverSettings] = useState<DriverSettings | null>(
    null
  );
  const [systemSettings, setSystemSettings] = useState<SystemSettings | null>(
    null
  );

  const load = async () => {
    const username = currentUser?.username;
    if (username) {
      const [u, v, d] = await Promise.all([
        UserSettingsService.getNotificationSettings(username),
        VendorSettingsService.getSettings(username),
        DriverSettingsService.getSettings(username),
      ]);
      if (u) setUserSettings(u);
      if (v) setVendorSettings(v);
      if (d) setDriverSettings(d);
    } else {
      setUserSettings(null);
      setVendorSettings(null);
      setDriverSettings(null);
    }
    const sys = await SystemSettingsService.getSettings();
    if (sys) setSystemSettings(sys);
  };

  useEffect(() => {
    load();
  }, [currentUser]);

  const updateSetting = async (
    scope: 'user' | 'vendor' | 'driver' | 'system',
    key: string,
    value: any
  ) => {
    const username = currentUser?.username;
    if (scope === 'user') {
      setUserSettings((prev) => {
        const updated = {
          ...(prev || ({} as NotificationSettings)),
          [key]: value,
        };
        return updated as NotificationSettings;
      });
      if (username) {
        await UserSettingsService.saveNotificationSettings(username, {
          ...(userSettings || ({} as NotificationSettings)),
          [key]: value,
        });
      }
    } else if (scope === 'vendor') {
      setVendorSettings((prev) => {
        const updated = { ...(prev || ({} as VendorSettings)), [key]: value };
        return updated as VendorSettings;
      });
      if (username) {
        await VendorSettingsService.saveSettings(username, {
          ...(vendorSettings || ({} as VendorSettings)),
          [key]: value,
        });
      }
    } else if (scope === 'driver') {
      setDriverSettings((prev) => {
        const updated = { ...(prev || ({} as DriverSettings)), [key]: value };
        return updated as DriverSettings;
      });
      if (username) {
        await DriverSettingsService.saveSettings(username, {
          ...(driverSettings || ({} as DriverSettings)),
          [key]: value,
        });
      }
    } else if (scope === 'system') {
      setSystemSettings((prev) => {
        const updated = { ...(prev || ({} as SystemSettings)), [key]: value };
        return updated as SystemSettings;
      });
      await SystemSettingsService.saveSettings({
        ...(systemSettings || ({} as SystemSettings)),
        [key]: value,
      });
    }
  };

  const refreshSettings = async () => {
    await load();
  };

  return (
    <SettingsContext.Provider
      value={{
        vendorSettings,
        driverSettings,
        notificationSettings,
        systemSettings,
        cryptoSettings,
        updateVendorSetting,
        updateDriverSetting,
        updateNotificationSetting,
        updateSystemSetting,
        updateCryptoSetting,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
