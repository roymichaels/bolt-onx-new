import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { Business } from '@/types/business';
import { BusinessService } from './BusinessService';
import { BusinessCrossPromotion } from '@/types/business';

export class CrossPromotionService {
  static async createPromotion(
    sourceBusinessId: string,
    targetBusinessId: string
  ): Promise<BusinessCrossPromotion> {
    const promo: BusinessCrossPromotion = {
      id: generateId(),
      sourceBusinessId,
      targetBusinessId,
      createdAt: new Date().toISOString(),
    };

    await new Promise<void>((resolve, reject) => {
      gun
        .get('onx_business_promotions')
        .get(promo.id)
        .put(promo, ack => {
          if (ack.err) reject(new Error(ack.err));
          else resolve();
        });
    });

    return promo;
  }

  static async getPromotedBusinesses(): Promise<Business[]> {
    return new Promise(resolve => {
      const promos: BusinessCrossPromotion[] = [];
      gun
        .get('onx_business_promotions')
        .map()
        .once((data, id) => {
          if (data) {
            promos.push({ ...(data as BusinessCrossPromotion), id });
          }
        });

      setTimeout(async () => {
        const results: Business[] = [];
        for (const p of promos) {
          const biz = await BusinessService.getBusiness(p.targetBusinessId);
          if (biz) {
            if (!results.find(b => b.id === biz.id)) {
              results.push(biz);
            }
          }
        }
        resolve(results);
      }, 500);
    });
  }
}
