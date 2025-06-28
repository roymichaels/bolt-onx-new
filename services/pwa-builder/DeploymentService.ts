import axios from 'axios';
import { loggingService } from '@/services/logging';
import { TenantService } from '@/services/tenant/TenantService';

const PINATA_JWT = process.env.EXPO_PUBLIC_PINATA_JWT || '';

export class DeploymentService {
  static async upload(
    file: File,
    tenantId: string = TenantService.getCurrentTenantId()
  ): Promise<{ hash: string; url: string }> {
    if (!PINATA_JWT) {
      throw new Error('Missing Pinata token');
    }
    try {
      const formData = new FormData();
      const filename = file.name || `file-${Date.now()}`;
      const path = `${tenantId}/${filename}`;
      formData.append('file', file, path);
      const metadata = JSON.stringify({
        name: path,
        keyvalues: {
          uploadedAt: new Date().toISOString(),
          tenantId,
          type: 'pwa-build',
        },
      });
      formData.append('pinataMetadata', metadata);
      const options = JSON.stringify({
        cidVersion: 0,
        wrapWithDirectory: true,
      });
      formData.append('pinataOptions', options);

      const response = await axios.post(
        'https://api.pinata.cloud/pinning/pinFileToIPFS',
        formData,
        {
          maxBodyLength: Infinity,
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${PINATA_JWT}`,
          },
          timeout: 30000,
        }
      );

      if (response.data?.IpfsHash) {
        const url = `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`;
        loggingService.info('DeploymentService: upload successful', url);
        return { hash: response.data.IpfsHash, url };
      }
      loggingService.error('DeploymentService: no IPFS hash returned');
      throw new Error('No IPFS hash returned');
    } catch (error: any) {
      loggingService.error(
        'DeploymentService: upload failed',
        error.response?.data || error.message
      );
      throw new Error(error.message || 'Upload failed');
    }
  }

  static async uploadBuild(file: File): Promise<string | null> {
    try {
      const { url } = await this.upload(file);
      return url;
    } catch {
      return null;
    }
  }
}
