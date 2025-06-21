import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

const FLAG_KEY = 'pwa_installed';

export function useInstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    const flag = window.localStorage.getItem(FLAG_KEY) === 'true';
    setInstalled(flag);

    const handleBefore = (e: Event) => {
      e.preventDefault();
      if (!flag) {
        setDeferred(e as BeforeInstallPromptEvent);
      }
    };

    const handleInstalled = () => {
      window.localStorage.setItem(FLAG_KEY, 'true');
      setInstalled(true);
      setDeferred(null);
    };

    window.addEventListener('beforeinstallprompt', handleBefore as any);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBefore as any);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferred || Platform.OS !== 'web' || !window.localStorage) return;
    deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === 'accepted') {
      window.localStorage.setItem(FLAG_KEY, 'true');
      setInstalled(true);
    }
    setDeferred(null);
  }, [deferred]);

  return { shouldShowInstall: !!deferred && !installed, promptInstall };
}
