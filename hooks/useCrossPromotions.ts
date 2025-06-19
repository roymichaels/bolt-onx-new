import { useState, useEffect } from 'react';
import { Business } from '@/types/business';
import { CrossPromotionService } from '@/services/business/CrossPromotionService';

export function useCrossPromotions() {
  const [promotions, setPromotions] = useState<Business[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await CrossPromotionService.getPromotedBusinesses();
      setPromotions(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return { promotions, loading, refresh: load };
}
