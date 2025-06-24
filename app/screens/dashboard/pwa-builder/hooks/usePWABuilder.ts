import { useState } from 'react';
import type { PWAConfig } from '@/types';

export function usePWABuilder() {
  const [config, setConfig] = useState<PWAConfig>({
    name: '',
    shortName: '',
    description: '',
    themeColor: '#ffffff',
    backgroundColor: '#ffffff',
    icon: '',
    screenshot: '',
  });

  const updateField = (field: keyof PWAConfig, value: string) => {
    setConfig((prev) => ({ ...prev, [field]: value }));
  };

  return { config, updateField };
}
