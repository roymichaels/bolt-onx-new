import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';

export type KYCStatus = 'pending' | 'approved' | 'rejected';

export interface KYCRecord {
  id: string;
  status: KYCStatus;
  startedAt: string;
  updatedAt: string;
  expiresAt?: string;
}

export class KYCService {
  static async startVerification(username: string): Promise<KYCRecord> {
    const id = generateId();
    const now = new Date().toISOString();
    const record: KYCRecord = {
      id,
      status: 'pending',
      startedAt: now,
      updatedAt: now,
    };
    gun.get('onx_kyc_verifications').get(username).put(record);
    return record;
  }

  static async updateStatus(
    username: string,
    status: KYCStatus
  ): Promise<void> {
    const now = new Date().toISOString();
    gun.get('onx_kyc_verifications').get(username).get('status').put(status);
    gun.get('onx_kyc_verifications').get(username).get('updatedAt').put(now);

    if (status === 'approved') {
      const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
      gun.get('onx_kyc_verifications').get(username).get('expiresAt').put(expiresAt);
    }
  }

  static async getVerification(username: string): Promise<KYCRecord | null> {
    return new Promise((resolve) => {
      gun.get('onx_kyc_verifications').get(username).once((data) => {
        resolve(data ? (data as KYCRecord) : null);
      });
    });
  }

  static async isExpired(username: string): Promise<boolean> {
    const record = await this.getVerification(username);
    if (!record || !record.expiresAt) return true;
    return new Date(record.expiresAt).getTime() < Date.now();
  }
}
=======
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
          () => resolve(),
        );
    });
  }
  static async uploadDocument(file: File): Promise<string | null> {
    return uploadImageToPinata(file);
  }

  static async submitVerification(
    username: string,
    file: File,
    level: number = 1,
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
      gun.get('onx_kyc_verifications').get(username).once((data) => {
        resolve(data || null);
      });
    });
  }

  static async updateStatus(
    username: string,
    status: 'verified' | 'rejected',
    level?: number,
    expiresAt?: string,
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
      gun.get('onx_user_reputation').get(username).once((data) => {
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
    action: string,
  ): void {
    gun
      .get('onx_cross_business_activity')
      .get(username)
      .get(`${businessId}_${Date.now()}`)
      .put({ businessId, action, timestamp: new Date().toISOString() });
  }
}

