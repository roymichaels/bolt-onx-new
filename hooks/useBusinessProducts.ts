// hooks/useBusinessProducts.ts
import { useState, useEffect } from 'react';
import { BusinessProduct } from '@/types/business';
import { BusinessService } from '@/services/business/BusinessService';
import { useGlobalState } from './useGlobalState';

export function useBusinessProducts(identifier?: string) {
  const [products, setProducts] = useState<BusinessProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [realId, setRealId] = useState<string | null>(null);
  const { currentUser } = useGlobalState();

  // Resolve slug to actual business ID
  useEffect(() => {
    if (!identifier) return;
    BusinessService.getBusiness(identifier).then((b) => {
      setRealId(b ? b.id : null);
    });
  }, [identifier]);

  // Subscribe to realtime updates
  useEffect(() => {
    if (!realId) return;
    loadProducts(realId);
    const off = BusinessService.onBusinessProducts(realId, (pid, p) => {
      setProducts((prev) => {
        // deletion
        if (!p) return prev.filter((pr) => pr.id !== pid);
        // update or insert
        const idx = prev.findIndex((pr) => pr.id === pid);
        const next = [...prev];
        if (idx >= 0) next[idx] = p;
        else next.unshift(p);
        return next.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
      });
    });
    return () => off();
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

  const deleteProduct = async (productId: string) => {
    if (!realId) return;
    try {
      await BusinessService.deleteBusinessProduct(realId, productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
    } catch (err) {
      console.error('Error deleting product:', err);
    }
  };

  const updateProduct = async (
    productId: string,
    data: Partial<BusinessProduct>,
  ) => {
    if (!realId) return;
    try {
      await BusinessService.updateBusinessProduct(realId, productId, data);
      setProducts((prev) => {
        const idx = prev.findIndex((p) => p.id === productId);
        if (idx === -1) return prev;
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          ...data,
          updatedAt: new Date().toISOString(),
        };
        return next;
      });
    } catch (err) {
      console.error('Error updating product:', err);
    }
  };

  return {
    products,
    loading,
    refresh: () => loadProducts(realId || undefined),
    deleteProduct,
    updateProduct,
  };
}
