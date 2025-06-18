import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { uploadImageToPinata } from '@/services/pinata';

export interface KYCRecord {
  status: 'unverified' | 'pending' | 'verified' | 'rejected';
  level: number;
  documentUrl?: string;
  expiresAt?: string;
  submittedAt?: string;
  updatedAt: string;
}

export class KYCService {
  static async initUser(username: string): Promise<void> {
    await new Promise<void>((resolve) => {
      gun
        .get('onx_kyc_verifications')
        .get(username)
        .put(
          {
            status: 'unverified',
            level: 0,
            updatedAt: new Date().toISOString(),
          },
          () => resolve()
        );
    });
  }
  static async uploadDocument(file: File): Promise<string | null> {
    return uploadImageToPinata(file);
  }

  static async submitVerification(
    username: string,
    file: File,
    level: number = 1
  ): Promise<KYCRecord> {
    const url = await this.uploadDocument(file);
    const record: KYCRecord = {
      status: 'pending',
      level,
      documentUrl: url || undefined,
      submittedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await new Promise<void>((resolve, reject) => {
      gun
        .get('onx_kyc_verifications')
        .get(username)
        .put(record, (ack: any) => {
          if (ack.err) reject(new Error(ack.err));
          else resolve();
        });
    });
    return record;
  }

  static async getStatus(username: string): Promise<KYCRecord | null> {
    return new Promise((resolve) => {
      gun
        .get('onx_kyc_verifications')
        .get(username)
        .once((data) => {
          resolve(data || null);
        });
    });
  }

  static async updateStatus(
    username: string,
    status: 'verified' | 'rejected',
    level?: number,
    expiresAt?: string
  ): Promise<void> {
    const updates: Partial<KYCRecord> = {
      status,
      level,
      expiresAt,
      updatedAt: new Date().toISOString(),
    };
    await new Promise<void>((resolve, reject) => {
      gun
        .get('onx_kyc_verifications')
        .get(username)
        .put(updates, (ack: any) => {
          if (ack.err) reject(new Error(ack.err));
          else resolve();
        });
    });
  }

  static isExpired(record: KYCRecord | null): boolean {
    return !!(
      record?.expiresAt && new Date(record.expiresAt).getTime() < Date.now()
    );
  }

  static async ensureVerified(username: string): Promise<void> {
    const record = await this.getStatus(username);
    if (!record || record.status !== 'verified' || this.isExpired(record)) {
      throw new Error('KYC verification required');
    }
  }

  static async getReputation(username: string): Promise<number> {
    return new Promise((resolve) => {
      gun
        .get('onx_user_reputation')
        .get(username)
        .once((data) => {
          resolve(data?.score || 0);
        });
    });
  }

  static async setReputation(username: string, score: number): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      gun
        .get('onx_user_reputation')
        .get(username)
        .put({ score }, (ack: any) => {
          if (ack.err) reject(new Error(ack.err));
          else resolve();
        });
    });
  }

  static logBusinessActivity(
    username: string,
    businessId: string,
    action: string
  ): void {
    gun
      .get('onx_cross_business_activity')
      .get(username)
      .get(`${businessId}_${Date.now()}`)
      .put({ businessId, action, timestamp: new Date().toISOString() });
  }
}
