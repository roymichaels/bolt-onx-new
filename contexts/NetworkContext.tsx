import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { globalState } from '@/services/globalState';

interface NetworkContextProps {
  isOnline: boolean;
}

const NetworkContext = createContext<NetworkContextProps>({ isOnline: true });

export const NetworkProvider = ({ children }: { children: React.ReactNode }) => {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    let mounted = true;

    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined'
    ) {
      const handleOnline = () => {
        if (mounted) {
          setIsOnline(true);
          globalState.setNetworkStatus(true);
        }
      };
      const handleOffline = () => {
        if (mounted) {
          setIsOnline(false);
          globalState.setNetworkStatus(false);
        }
      };

      setIsOnline(navigator.onLine);
      globalState.setNetworkStatus(navigator.onLine);

      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);

      return () => {
        mounted = false;
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }

    globalState.setNetworkStatus(true);
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <NetworkContext.Provider value={{ isOnline }}>
      {children}
    </NetworkContext.Provider>
  );
};

export const useNetwork = () => useContext(NetworkContext);
