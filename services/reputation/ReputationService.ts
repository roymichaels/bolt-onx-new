import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { CrossBusinessActivity, UserReputation } from '@/types/kyc';
import { loggingService } from '@/services/logging/LoggingService';

export class ReputationService {
  private static async _get(userId: string): Promise<UserReputation> {
    return new Promise(resolve => {
      gun.get('onx_user_reputation').get(userId).once((data: any) => {
        if (data) {
          resolve({ ...data, userId });
        } else {
          const now = new Date().toISOString();
          resolve({
            userId,
            overallScore: 0,
            businessScores: {},
            totalTransactions: 0,
            successfulTransactions: 0,
            disputeCount: 0,
            flags: [],
            lastActivity: now,
            createdAt: now,
            updatedAt: now,
          });
        }
      });
    });
  }

  static async calculateReputation(userId: string): Promise<UserReputation> {
    const rep = await this._get(userId);
    const successRate = rep.totalTransactions
      ? rep.successfulTransactions / rep.totalTransactions
      : 0;
    rep.overallScore = Math.min(100, Math.max(0, Math.round(successRate * 100 - rep.disputeCount * 5)));
    rep.updatedAt = new Date().toISOString();
    await new Promise<void>((resolve, reject) => {
      gun.get('onx_user_reputation').get(userId).put(rep, (ack: any) => {
        if (ack.err) reject(new Error(ack.err));
        else resolve();
      });
    });
    return rep;
  }

  static async updateBusinessReputation(userId: string, businessId: string, score: number, reason: string): Promise<void> {
    loggingService.info('ReputationService: update business score', userId, businessId, score);
    const rep = await this._get(userId);
    rep.businessScores[businessId] = score;
    if (reason) rep.flags.push(reason);
    rep.updatedAt = new Date().toISOString();
    await new Promise<void>((resolve, reject) => {
      gun.get('onx_user_reputation').get(userId).put(rep, (ack: any) => {
        if (ack.err) reject(new Error(ack.err));
        else resolve();
      });
    });
  }

  static async getFlagsAndWarnings(userId: string): Promise<string[]> {
    const rep = await this._get(userId);
    return rep.flags;
  }

  static async addCrossBusinessActivity(userId: string, businessId: string, activity: CrossBusinessActivity): Promise<void> {
    loggingService.info('ReputationService: add activity', userId, businessId, activity.activityType);
    const act = { ...activity, id: generateId(), userId, businessId };
    await new Promise<void>((resolve, reject) => {
      gun
        .get('onx_cross_business_activity')
        .get(userId)
        .get(act.id)
        .put(act, (ack: any) => {
          if (ack.err) reject(new Error(ack.err));
          else resolve();
        });
    });
    await this.calculateReputation(userId);
  }

  static async getUserReputationAcrossBusinesses(userId: string): Promise<Record<string, number>> {
    const rep = await this._get(userId);
    return rep.businessScores;
  }
}
