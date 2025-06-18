import { useState, useEffect } from 'react';
import { BusinessProduct } from '@/types/business';
import { BusinessService } from '@/services/business/BusinessService';

export function useBusinessProducts(businessId?: string) {
  const [products, setProducts] = useState<BusinessProduct[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (businessId) {
      loadProducts();
    }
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
