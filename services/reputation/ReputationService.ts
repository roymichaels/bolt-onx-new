// services/reputation/ReputationService.ts

import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { CrossBusinessActivity, UserReputation } from '@/types/kyc';
import { loggingService } from '@/services/logging';

export class ReputationService {
  private static _serializeFlags(flags: string[]): Record<string, string> {
    const result: Record<string, string> = {};
    flags.forEach((flag, idx) => {
      if (typeof flag === 'string') {
        result[idx.toString()] = flag;
      }
    });
    return result;
  }

  private static _deserializeFlags(data: any): string[] {
    if (!data) return [];
    if (Array.isArray(data)) {
      return data.filter((f) => typeof f === 'string');
    }
    return Object.keys(data)
      .filter((key) => /^\d+$/.test(key))
      .sort((a, b) => Number(a) - Number(b))
      .map((key) => data[key])
      .filter((f) => typeof f === 'string');
  }

  private static async _get(userId: string): Promise<UserReputation> {
    return new Promise((resolve) => {
      gun
        .get('onx_user_reputation')
        .get(userId)
        .once((data: any) => {
          if (data) {
            const flags = this._deserializeFlags(data.flags);
            const rep: UserReputation = {
              ...data,
              flags,
              userId,
            };
            resolve(rep);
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

    // compute new overall score
    const successRate = rep.totalTransactions
      ? rep.successfulTransactions / rep.totalTransactions
      : 0;
    rep.overallScore = Math.min(
      100,
      Math.max(0, Math.round(successRate * 100 - rep.disputeCount * 5)),
    );
    rep.updatedAt = new Date().toISOString();

    const storeRep = { ...rep, flags: this._serializeFlags(rep.flags) };
    const userRef = gun.get('onx_user_reputation').get(userId);

    // --- CLEAR OUT ANY OLD STRUCTURE FIRST ---
    await new Promise<void>((resolve) =>
      userRef.put(null as any, () => resolve()),
    );

    // --- WRITE NEW CLEAN OBJECT AT ROOT ---
    await new Promise<void>((resolve, reject) => {
      userRef.put(storeRep, (ack: any) => {
        if (ack.err) reject(new Error(ack.err));
        else resolve();
      });
    });

    return rep;
  }

  static async updateBusinessReputation(
    userId: string,
    businessId: string,
    score: number,
    reason: string,
  ): Promise<void> {
    loggingService.info(
      'ReputationService: update business score',
      userId,
      businessId,
      score,
    );
    const rep = await this._get(userId);

    // update in‐memory rep
    rep.businessScores[businessId] = score;
    if (reason) rep.flags.push(reason);
    rep.updatedAt = new Date().toISOString();

    const storeRep = { ...rep, flags: this._serializeFlags(rep.flags) };
    const userRef = gun.get('onx_user_reputation').get(userId);

    // --- CLEAR OUT ANY OLD STRUCTURE FIRST ---
    await new Promise<void>((resolve) =>
      userRef.put(null as any, () => resolve()),
    );

    // --- WRITE NEW CLEAN OBJECT AT ROOT ---
    await new Promise<void>((resolve, reject) => {
      userRef.put(storeRep, (ack: any) => {
        if (ack.err) reject(new Error(ack.err));
        else resolve();
      });
    });
  }

  static async getFlagsAndWarnings(userId: string): Promise<string[]> {
    const rep = await this._get(userId);
    return rep.flags;
  }

  static async addCrossBusinessActivity(
    userId: string,
    businessId: string,
    activity: CrossBusinessActivity,
  ): Promise<void> {
    loggingService.info(
      'ReputationService: add activity',
      userId,
      businessId,
      activity.activityType,
    );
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
    // recalc reputation after recording activity
    await this.calculateReputation(userId);
  }

  static async getUserReputationAcrossBusinesses(
    userId: string,
  ): Promise<Record<string, number>> {
    const rep = await this._get(userId);
    return rep.businessScores;
  }
}
