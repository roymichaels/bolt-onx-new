import { useState, useEffect } from 'react';
import { BusinessProduct } from '@/types/business';
import { BusinessService } from '@/services/business/BusinessService';

export function useBusinessProducts(identifier?: string) {
  const [products, setProducts] = useState<BusinessProduct[]>([]);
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
    loadProducts(realId);
    const off = BusinessService.onBusinessProducts(realId, (p) => {
      setProducts((prev) => {
        const index = prev.findIndex((pr) => pr.id === p.id);
        if (index !== -1) {
          const list = [...prev];
          list[index] = p;
          return list.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          );
        }
        return [p, ...prev].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
      });
    });
    return () => {
      off();
    };
  }, [realId]);

  const loadProducts = async (id = realId) => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await BusinessService.getBusinessProducts(id);
      setProducts(data);
    } catch (err) {
      console.error('Error loading products:', err);
    } finally {
      setLoading(false);
    }
  };

  return {
    products,
    loading,
    refresh: () => loadProducts(realId || undefined),
  };
}
