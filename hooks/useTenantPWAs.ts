import { useState, useEffect } from 'react';
import { PWADeploymentService } from '@/services/pwa/PWADeploymentService';
import type { PWADeployment } from '@/types';

export function useTenantPWAs() {
  const [deployments, setDeployments] = useState<PWADeployment[]>([]);
  const [loading, setLoading] = useState(false);

  const loadDeployments = async () => {
    setLoading(true);
    try {
      const data = await PWADeploymentService.getAllDeployments();
      setDeployments(data);
    } catch (err) {
      console.error('useTenantPWAs: failed to load deployments', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeployments();
  }, []);

  return { deployments, loading, refresh: loadDeployments };
}
