import axios from 'axios';
import { loggingService } from '@/services/logging';

const PINATA_JWT = process.env.EXPO_PUBLIC_PINATA_JWT || '';

export class DeploymentService {
  static async uploadBuild(file: File): Promise<string | null> {
    if (!PINATA_JWT) {
      throw new Error('Missing Pinata token');
    }
    try {
      const formData = new FormData();
      formData.append('file', file);
      const metadata = JSON.stringify({
        name: `pwa-build-${Date.now()}`,
        keyvalues: { uploadedAt: new Date().toISOString(), type: 'pwa-build' },
      });
      formData.append('pinataMetadata', metadata);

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
        },
      );

      if (response.data?.IpfsHash) {
        const url = `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`;
        loggingService.info('DeploymentService: upload successful', url);
        return url;
      }
      loggingService.error('DeploymentService: no IPFS hash returned');
      return null;
    } catch (error: any) {
      loggingService.error(
        'DeploymentService: upload failed',
        error.response?.data || error.message,
      );
      throw new Error(error.message || 'Upload failed');
    }
  }
}
