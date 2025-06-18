import { useState, useEffect } from 'react';
import { StorageService } from '@/services/storage';

const STORAGE_KEY = 'age_confirmed';

export function useAgeConfirmation() {
  const [confirmed, setConfirmed] = useState<boolean | null>(null);

  useEffect(() => {
    const load = async () => {
      const value = await StorageService.get<boolean>(STORAGE_KEY);
      setConfirmed(value === true);
    };
    load();
  }, []);

  const confirm = async () => {
    await StorageService.set(STORAGE_KEY, true);
    setConfirmed(true);
  };

  return { confirmed, confirm };
}
