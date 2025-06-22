import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { Banner } from '@/types';

export class BannersService {
  static async createBanner(data: { userId: string; content: string; mediaUrl?: string }): Promise<Banner> {
    const id = generateId();
    const createdAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const banner: Banner = {
      id,
      userId: data.userId,
      content: data.content,
      mediaUrl: data.mediaUrl,
      createdAt,
      expiresAt,
      viewsCount: 0,
    };
    gun.get('onx_banners').get(id).put(banner);
    return banner;
  }

  static async getBanners(): Promise<Banner[]> {
    return new Promise(resolve => {
      const banners: Banner[] = [];
      const now = Date.now();
      gun.get('onx_banners').map().once((bannerData, bannerId) => {
        if (bannerData && bannerData.userId) {
          const expires = new Date(bannerData.expiresAt || 0).getTime();
          if (expires > now) {
            banners.push({ id: bannerId, ...bannerData });
          }
        }
      });
      setTimeout(() => {
        resolve(banners.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      }, 200);
    });
  }

  static async getBannersByUser(userId: string): Promise<Banner[]> {
    const banners = await this.getBanners();
    return banners.filter(b => b.userId === userId);
  }

  static async deleteBanner(bannerId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        gun
          .get('onx_banners')
          .get(bannerId)
          .put(null, (ack: any) => {
            ack.err ? reject(new Error(ack.err)) : resolve();
          });
      } catch (error) {
        reject(error);
      }
    });
  }
}
