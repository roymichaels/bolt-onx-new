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
