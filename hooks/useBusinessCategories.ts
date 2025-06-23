import { useState, useEffect } from 'react';
import { BusinessCategory } from '@/types/business';
import { BusinessService } from '@/services/business/BusinessService';

export function useBusinessCategories(identifier?: string) {
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [realId, setRealId] = useState<string | null>(null);

  // Resolve slug/username to actual business ID
  useEffect(() => {
    if (!identifier) return;
    BusinessService.getBusiness(identifier).then((b) => {
      setRealId(b ? b.id : null);
    });
  }, [identifier]);

  useEffect(() => {
    if (!realId) return;
    load(realId);
    const off = BusinessService.onBusinessCategories(realId, (c) => {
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
  }, [realId]);

  const load = async (id = realId) => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await BusinessService.getCategories(id);
      setCategories(data);
    } catch (err) {
      console.error('Error loading categories:', err);
    } finally {
      setLoading(false);
    }
  };

  return { categories, loading, refresh: () => load(realId || undefined) };
}
