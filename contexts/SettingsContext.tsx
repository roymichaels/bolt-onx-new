import React, { createContext, useContext, useEffect, useState } from 'react';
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
        userSettings,
        vendorSettings,
        driverSettings,
        systemSettings,
        updateSetting,
        refreshSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
