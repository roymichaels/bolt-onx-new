import { useState, useEffect } from 'react';
import { BusinessCategory } from '@/types/business';
import { BusinessService } from '@/services/business/BusinessService';

export function useBusinessCategories(businessId?: string) {
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!businessId) return;
    load();
    const off = BusinessService.onBusinessCategories(businessId, (c) => {
      setCategories((prev) => {
        const index = prev.findIndex((cc) => cc.id === c.id);
        if (index !== -1) {
          const list = [...prev];
          list[index] = c;
          return list;
        }
        return [...prev, c];
      });
    });
    return () => off();
  }, [businessId]);

  const load = async () => {
    if (!businessId) return;
    setLoading(true);
    try {
      const data = await BusinessService.getCategories(businessId);
      setCategories(data);
    } catch (err) {
      console.error('Error loading categories:', err);
    } finally {
      setLoading(false);
    }
  };

  return { categories, loading, refresh: load };
}
