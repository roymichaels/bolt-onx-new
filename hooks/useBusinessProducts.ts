import { useState, useEffect } from 'react';
import { BusinessProduct } from '@/types/business';
import { BusinessService } from '@/services/business/BusinessService';

export function useBusinessProducts(businessId?: string) {
  const [products, setProducts] = useState<BusinessProduct[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!businessId) return;
    loadProducts();
    const off = BusinessService.onBusinessProducts(businessId, (p) => {
      setProducts((prev) => {
        const index = prev.findIndex((pr) => pr.id === p.id);
        if (index !== -1) {
          const list = [...prev];
          list[index] = p;
          return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        }
        return [p, ...prev].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      });
    });
    return () => {
      off();
    };
  }, [businessId]);

  const loadProducts = async () => {
    if (!businessId) return;
    setLoading(true);
    try {
      const data = await BusinessService.getBusinessProducts(businessId);
      setProducts(data);
    } catch (err) {
      console.error('Error loading products:', err);
    } finally {
      setLoading(false);
    }
  };

  return { products, loading, refresh: loadProducts };
}
