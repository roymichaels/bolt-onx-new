import { useState, useEffect, useRef } from 'react';
import { BannersService } from '@/services/banners/BannersService';
import { Banner, UserRole } from '@/types';
import { useGlobalState } from './useGlobalState';
import { isAdminOrAbove } from '@/utils/helpers';

export function useBanners(userId?: string) {
  const { currentUser } = useGlobalState();
  const [banners, setBanners] = useState<Banner[]>([]);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    if (currentUser || userId) loadBanners();
    return () => {
      isMounted.current = false;
    };
  }, [currentUser, userId]);

  const loadBanners = async () => {
    if (userId) {
      const data = await BannersService.getBannersByUser(userId);
      if (isMounted.current) setBanners(data);
      return;
    }
    if (!currentUser) return;
    const data = await BannersService.getBanners();
    if (isMounted.current) setBanners(data);
  };

  const createBanner = async (content: string, mediaUrl?: string) => {
    if (!currentUser) return null;
    if (userId && currentUser.username !== userId && !isAdminOrAbove(currentUser.role as UserRole)) {
      return null;
    }
    const banner = await BannersService.createBanner({
      userId: currentUser.username,
      content,
      mediaUrl,
    });
    if (isMounted.current) setBanners(prev => [banner, ...prev]);
    return banner;
  };

  const deleteBanner = async (bannerId: string) => {
    if (!currentUser) return;
    const banner = banners.find(b => b.id === bannerId);
    if (!banner) return;
    if (banner.userId !== currentUser.username && !isAdminOrAbove(currentUser.role as UserRole)) return;
    await BannersService.deleteBanner(bannerId);
    if (isMounted.current) setBanners(prev => prev.filter(b => b.id !== bannerId));
  };

  return { banners, createBanner, deleteBanner, refresh: loadBanners };
}
