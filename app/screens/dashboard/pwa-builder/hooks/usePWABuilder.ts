import { useState } from 'react';

export interface PWAConfig {
  name: string;
  shortName: string;
  description: string;
  themeColor: string;
  backgroundColor: string;
  icon?: string;
  screenshot?: string;
}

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
