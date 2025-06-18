import { useState, useEffect, useRef } from 'react';
import { BusinessProduct } from '@/types/business';
import { BusinessService } from '@/services/business/BusinessService';

export function useUserBusinessProducts(userId?: string) {
  const [products, setProducts] = useState<BusinessProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const isMounted = useRef(true);

  useEffect(() => {
    if (!userId) return;
    loadProducts();
    return () => {
      isMounted.current = false;
    };
  }, [userId]);

  const loadProducts = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await BusinessService.getUserBusinessProducts(userId);
      if (isMounted.current) {
        setProducts(data);
      }
    } catch (err) {
      console.error('Error loading user products:', err);
    } finally {
      if (isMounted.current) setLoading(false);
    }
  };

  return { products, loading, refresh: loadProducts };
}
