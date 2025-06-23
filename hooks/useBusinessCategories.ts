import { useState, useEffect } from 'react';
import { BusinessCategory } from '@/types/business';
import { BusinessService } from '@/services/business/BusinessService';

export function useBusinessCategories(identifier?: string) {
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [realId, setRealId] = useState<string | null>(null);

  // Resolve slug to actual business ID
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
          return list.sort(
            (a, b) =>
              new Date(b.createdAt || 0).getTime() -
              new Date(a.createdAt || 0).getTime(),
          );
        }
        return [...prev, c].sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime(),
        );
      });
    });
    return () => off();
  }, [realId]);

  const load = async (id = realId) => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await BusinessService.getCategories(id);
      setCategories(
        data.sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime(),
        ),
      );
    } catch (err) {
      console.error('Error loading categories:', err);
    } finally {
      setLoading(false);
    }
  };

  return { categories, loading, refresh: load };
}
