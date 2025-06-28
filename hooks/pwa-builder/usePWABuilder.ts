import { useState, useEffect } from 'react';
import type { PWAConfig, Business } from '@/types';
import { BusinessService } from '@/services/business/BusinessService';

export function usePWABuilder(business?: Business | null) {
  const [config, setConfig] = useState<PWAConfig>(() => ({
    name: business?.name || '',
    shortName: business?.slug || '',
    description: business?.description || '',
    themeColor: business?.themeColor || '#ffffff',
    backgroundColor: '#ffffff',
    icon: business?.logo || '',
    screenshot: business?.banner || '',
  }));

  useEffect(() => {
    if (!business?.id) return;

    let isMounted = true;
    BusinessService.getBusiness(business.id).then((b) => {
      if (b && isMounted) {
        setConfig({
          name: b.name,
          shortName: b.slug,
          description: b.description,
          themeColor: b.themeColor || '#ffffff',
          backgroundColor: '#ffffff',
          icon: b.logo || '',
          screenshot: b.banner || '',
        });
      }
    });

    return () => {
      isMounted = false;
    };
  }, [business?.id]);

  const updateField = (field: keyof PWAConfig, value: string) => {
    setConfig((prev) => ({ ...prev, [field]: value }));
  };

  return { config, updateField };
}
