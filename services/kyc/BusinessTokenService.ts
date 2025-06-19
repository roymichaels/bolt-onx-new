import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { loggingService } from '@/services/logging/LoggingService';
import { BusinessToken } from '@/types/kyc';

export class BusinessTokenService {
  static async issue(userId: string, businessId: string, expiresInSeconds = 3600): Promise<BusinessToken> {
    const token: BusinessToken = {
      id: generateId(),
      userId,
      businessId,
      issuedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString(),
    };
    await new Promise<void>((resolve, reject) => {
      gun
        .get('onx_business_tokens')
        .get(token.id)
        .put(token, ack => {
          if (ack.err) reject(new Error(ack.err));
          else resolve();
        });
    });
    loggingService.info('BusinessTokenService: issued token', token.id);
    return token;
  }

  static async verify(tokenId: string, businessId: string): Promise<boolean> {
    const record: BusinessToken | null = await new Promise(resolve => {
      gun.get('onx_business_tokens').get(tokenId).once((data: any) => {
        resolve(data ? { ...data, id: tokenId } : null);
      });
    });
    if (!record) return false;
    if (record.businessId !== businessId) return false;
    if (new Date(record.expiresAt).getTime() < Date.now()) return false;
    // one-way: remove after use
    gun.get('onx_business_tokens').get(tokenId).put(null as any);
    loggingService.info('BusinessTokenService: verified token', tokenId);
    return true;
  }
}
