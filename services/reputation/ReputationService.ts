import { generateId } from '@/utils/helpers';
import { CrossBusinessActivity, UserReputation } from '@/types/kyc';
import { loggingService } from '@/services/logging';

export class ReputationService {
  private static _serializeFlags(flags: string[]): Record<string, string> {
    const result: Record<string, string> = {};
    flags.forEach((flag, idx) => {
      result[idx] = flag;
    });
    return result;
  }

  private static _deserializeFlags(data: any): string[] {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (typeof data === 'object') {
      return Object.keys(data)
        .sort()
        .map(key => data[key]);
    }
    return [];
  }
  private static async _get(userId: string): Promise<UserReputation> {
    return new Promise(resolve => {
      const done = (rep: UserReputation) => resolve(rep);
      const now = new Date().toISOString();
      const defaultRep: UserReputation = {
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
      };
      try {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-call
        gun
          .get('onx_reputation')
          .get(userId)
          .once((data: any) => {
            if (data && typeof data === 'object') {
              const flags =
                data.flags &&
                (Array.isArray(data.flags) || typeof data.flags === 'object')
                  ? this._deserializeFlags(data.flags)
                  : [];
              const rep: UserReputation = {
                ...data,
                flags,
                userId,
              };
              done(rep);
            } else {
              loggingService.warn('ReputationService: invalid record', userId, data);
              done(defaultRep);
            }
          });
      } catch (err) {
        loggingService.warn('ReputationService: failed to fetch reputation', err);
        done(defaultRep);
      }
    });
  }

  static async calculateReputation(userId: string): Promise<UserReputation> {
    const rep = await this._get(userId);
    const successRate = rep.totalTransactions
      ? rep.successfulTransactions / rep.totalTransactions
      : 0;
    rep.overallScore = Math.min(100, Math.max(0, Math.round(successRate * 100 - rep.disputeCount * 5)));
    rep.updatedAt = new Date().toISOString();
    const storeRep = { ...rep, flags: this._serializeFlags(rep.flags) };
    try {
      await new Promise<void>((resolve, reject) => {
          gun
            .get('onx_reputation')
            .get(userId)
            .put(storeRep, (ack: any) => {
              if (ack.err) reject(new Error(ack.err));
              else resolve();
            });
      });
    } catch (error) {
      loggingService.warn('ReputationService: failed to store reputation', error);
    }
    return rep;
  }

  static async updateBusinessReputation(userId: string, businessId: string, score: number, reason: string): Promise<void> {
    loggingService.info('ReputationService: update business score', userId, businessId, score);
    const rep = await this._get(userId);
    rep.businessScores[businessId] = score;
    if (reason) rep.flags.push(reason);
    rep.updatedAt = new Date().toISOString();
    const storeRep = { ...rep, flags: this._serializeFlags(rep.flags) };
    await new Promise<void>((resolve, reject) => {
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
