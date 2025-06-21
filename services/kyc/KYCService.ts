import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { uploadImageToPinata } from '@/services/pinata';
import { KYCVerification } from '@/types/kyc';
import { loggingService } from '@/services/logging';
import { eventEmitter } from '@/utils';
import { onceWithTimeout } from '@/utils/gunHelpers';

export type KYCStatus = KYCVerification['status'];

export class KYCService {
  static async initiateVerification(userId: string, documents: File[]): Promise<KYCVerification> {
    loggingService.info('KYCService: initiating verification for', userId);
    const uploaded = [] as KYCVerification['documents'];
    for (const file of documents) {
      try {
        const url = await uploadImageToPinata(file);
        if (url) {
          uploaded.push({ type: 'photo', url, status: 'pending' });
        }
      } catch (err) {
        loggingService.error('KYCService: document upload failed', err);
      }
    }
    const record: KYCVerification = {
      id: generateId(),
      userId,
      status: 'pending',
      verificationLevel: 1,
      submittedAt: new Date().toISOString(),
      documents: uploaded,
      rejectionReason: undefined,
    };

    const { documents: docs, ...recordWithoutDocs } = record;

    await new Promise<void>((resolve, reject) => {
      gun
        .get('onx_kyc_verifications')
        .get(record.id)
        .put(recordWithoutDocs, (ack: any) => {
          if (ack.err) reject(new Error(ack.err));
          else resolve();
        });
    });

    docs.forEach((doc, index) => {
      gun
        .get('onx_kyc_verifications')
        .get(record.id)
        .get('documents')
        .get(index.toString())
        .put(doc);
    });
    gun.get('onx_users').get(userId).get('verificationHistory').get(record.id).put(record.id);
    gun.get('onx_users').get(userId).get('lastKYCUpdate').put(record.submittedAt);
    gun.get('onx_users').get(userId).get('kycStatus').put('pending');
    return record;
  }

  static async updateVerificationStatus(verificationId: string, status: KYCStatus, verifiedBy: string): Promise<void> {
    loggingService.info('KYCService: updating verification', verificationId, 'status', status);
    const updates: Partial<KYCVerification> = {
      status,
      verifiedBy,
      verifiedAt: ['verified', 'premium'].includes(status) ? new Date().toISOString() : undefined,
      rejectionReason: status === 'banned' ? 'banned' : undefined,
    };
    await new Promise<void>((resolve, reject) => {
      gun
        .get('onx_kyc_verifications')
        .get(verificationId)
        .put(updates, (ack: any) => {
          if (ack.err) reject(new Error(ack.err));
          else resolve();
        });
    });
    const record = await this._getById(verificationId);
    if (record) {
      gun.get('onx_users').get(record.userId).get('kycStatus').put(status);
      gun.get('onx_users').get(record.userId).get('lastKYCUpdate').put(new Date().toISOString());
      eventEmitter.emit('kycStatusUpdated', record);
    }
  }

  static async getVerificationStatus(userId: string): Promise<KYCVerification | null> {
    const ids: string[] = [];
    await new Promise<void>(resolve => {
      gun.get('onx_kyc_verifications').map().once((data: any, key: string) => {
        if (data && data.userId === userId) {
          ids.push(key);
        }
      });
      setTimeout(resolve, 500);
    });
    if (ids.length === 0) return null;

    const records: KYCVerification[] = [];
    for (const id of ids) {
      const rec = await this._getById(id);
      if (rec) records.push(rec);
    }
    records.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
    return records[0];
  }

  static async getAllPendingVerifications(): Promise<KYCVerification[]> {
    const ids: string[] = [];
    await new Promise<void>(resolve => {
      gun.get('onx_kyc_verifications').map().once((data: any, key: string) => {
        if (data && data.status === 'pending') {
          ids.push(key);
        }
      });
      setTimeout(resolve, 500);
    });
    const pending: KYCVerification[] = [];
    for (const id of ids) {
      const rec = await this._getById(id);
      if (rec) pending.push(rec);
    }
    return pending;
  }

  static async checkVerificationExpiry(userId: string): Promise<boolean> {
    const record = await this.getVerificationStatus(userId);
    if (!record || !record.expiresAt) return false;
    return new Date(record.expiresAt).getTime() < Date.now();
  }

  private static async _getById(id: string): Promise<KYCVerification | null> {
    const base: any = await onceWithTimeout<any>(gun.get('onx_kyc_verifications').get(id));
    if (!base) return null;
    const docs: KYCVerification['documents'] = [];
    await new Promise<void>(resolve => {
      gun.get('onx_kyc_verifications').get(id).get('documents').map().once((doc) => {
        if (doc) docs.push(doc);
      });
      setTimeout(resolve, 100);
    });
    return { ...(base as any), id, documents: docs } as KYCVerification;
  }

  // --- Compatibility helpers used in tests and other services ---
  static async startVerification(userId: string): Promise<KYCVerification> {
    return this.initiateVerification(userId, []);
  }

  static async getVerification(userId: string): Promise<KYCVerification | null> {
    return this.getVerificationStatus(userId);
  }

  static async updateStatus(userId: string, status: KYCStatus): Promise<void> {
    const record = await this.getVerificationStatus(userId);
    if (record) {
      await this.updateVerificationStatus(record.id, status, 'system');
    }
  }

  static async isExpired(userId: string): Promise<boolean> {
    return this.checkVerificationExpiry(userId);
  }

  static async ensureVerified(_userId: string): Promise<void> {
    const userId = _userId;
    const current = await this.getVerificationStatus(userId);
    const expired = await this.isExpired(userId);

    if (!current || expired) {
      const rec = await this.startVerification(userId);
      await this.updateVerificationStatus(rec.id, 'verified', 'system');
      return;
    }

    if (current.status === 'unverified') {
      await this.updateVerificationStatus(current.id, 'verified', 'system');
    }
  }

  /**
   * Legacy shim used by BusinessService to record user actions within a
   * business context. In the current codebase this functionality lives in the
   * ReputationService so we delegate to it here for backwards compatibility.
   */
  static async logBusinessActivity(
    userId: string,
    businessId: string,
    activityType: string
  ): Promise<void> {
    const { ReputationService } = await import('@/services/reputation/ReputationService');
    await ReputationService.addCrossBusinessActivity(userId, businessId, {
      userId,
      businessId,
      activityType: activityType as any,
      activityData: {},
      timestamp: new Date().toISOString(),
      reputationImpact: 0,
      id: ''
    });
  }
}
