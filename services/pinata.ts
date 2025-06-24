import axios from 'axios';
import { loggingService } from '@/services/logging';
import { TenantService } from '@/services/tenant/TenantService';

const PINATA_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiI1NTQ3MTEzOS1hOWUzLTQxZTgtYTVlZS0xMmFlZDdjODYzMWIiLCJlbWFpbCI6InJveW1pY2hhZWxzZG90Y29tQHBtLm1lIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsInBpbl9wb2xpY3kiOnsicmVnaW9ucyI6W3siZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiRlJBMSJ9LHsiZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiTllDMSJ9XSwidmVyc2lvbiI6MX0sIm1mYV9lbmFibGVkIjpmYWxzZSwic3RhdHVzIjoiQUNUSVZFIn0sImF1dGhlbnRpY2F0aW9uVHlwZSI6InNjb3BlZEtleSIsInNjb3BlZEtleUtleSI6IjdhZWY0ZDlkYjc0ZTY4YjJkYWE5Iiwic2NvcGVkS2V5U2VjcmV0IjoiZTE1YjgwNGQ1OTRlZmYyOTFkZjYxYjkzYWNkYzRhNjBiN2VlODMxODgzNTM5MjNmZTc3MWZkMTc0YThkNTAxNyIsImV4cCI6MTc3ODQ0MzI2NH0.vORfX1_OuoMyweixAVwEGdd969ji3vYzIzw1VtDsxU8';

export const uploadImageToPinata = async (
  file: File,
): Promise<string | null> => {
  try {
    // Validate file first
    await validateFileForPinata(file);

    const formData = new FormData();
    formData.append('file', file);

    // Add metadata
    const metadata = JSON.stringify({
      name: TenantService.namespacedPath(`profile-image-${Date.now()}`),
      keyvalues: {
        uploadedAt: new Date().toISOString(),
        type: 'profile-image',
      },
    });
    formData.append('pinataMetadata', metadata);

    // Add options
    const options = JSON.stringify({
      cidVersion: 0,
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
        timeout: 30000, // 30 second timeout
      },
    );

    if (response.data && response.data.IpfsHash) {
      const imageUrl = `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`;
      loggingService.info('Pinata upload successful:', imageUrl);
      return imageUrl;
    } else {
      loggingService.error('Pinata upload failed: No IPFS hash returned');
      return null;
    }
  } catch (error: any) {
    loggingService.error(
      'Pinata upload failed:',
      error.response?.data || error.message,
    );

    // Return more specific error messages
    if (error.response?.status === 401) {
      throw new Error('Authentication failed. Please check API credentials.');
    } else if (error.response?.status === 413) {
      throw new Error('File too large. Maximum size is 10MB.');
    } else if (error.code === 'ECONNABORTED') {
      throw new Error('Upload timeout. Please try again.');
    } else {
      throw new Error(error.message || 'Upload failed. Please try again.');
    }
  }
};

export const uploadAudioToPinata = async (
  file: File,
): Promise<string | null> => {
  try {
    await validateAudioFileForPinata(file);

    const formData = new FormData();
    formData.append('file', file);

    const metadata = JSON.stringify({
      name: TenantService.namespacedPath(`voice-${Date.now()}`),
      keyvalues: {
        uploadedAt: new Date().toISOString(),
        type: 'voice-message',
      },
    });
    formData.append('pinataMetadata', metadata);

    const options = JSON.stringify({
      cidVersion: 0,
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
      },
    );

    if (response.data && response.data.IpfsHash) {
      const audioUrl = `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`;
      loggingService.info('Pinata audio upload successful:', audioUrl);
      return audioUrl;
    } else {
      loggingService.error('Pinata audio upload failed: No IPFS hash returned');
      return null;
    }
  } catch (error: any) {
    loggingService.error(
      'Pinata audio upload failed:',
      error.response?.data || error.message,
    );
    if (error.response?.status === 401) {
      throw new Error('Authentication failed. Please check API credentials.');
    } else if (error.response?.status === 413) {
      throw new Error('File too large. Maximum size is 10MB.');
    } else if (error.code === 'ECONNABORTED') {
      throw new Error('Upload timeout. Please try again.');
    } else {
      throw new Error(error.message || 'Upload failed. Please try again.');
    }
  }
};

export const uploadVideoToPinata = async (
  file: File,
): Promise<string | null> => {
  try {
    await validateVideoFileForPinata(file);

    const formData = new FormData();
    formData.append('file', file);

    const metadata = JSON.stringify({
      name: TenantService.namespacedPath(`video-${Date.now()}`),
      keyvalues: {
        uploadedAt: new Date().toISOString(),
        type: 'video',
      },
    });
    formData.append('pinataMetadata', metadata);

    const options = JSON.stringify({
      cidVersion: 0,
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
      },
    );

    if (response.data && response.data.IpfsHash) {
      const videoUrl = `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`;
      loggingService.info('Pinata video upload successful:', videoUrl);
      return videoUrl;
    } else {
      loggingService.error('Pinata video upload failed: No IPFS hash returned');
      return null;
    }
  } catch (error: any) {
    loggingService.error(
      'Pinata video upload failed:',
      error.response?.data || error.message,
    );
    if (error.response?.status === 401) {
      throw new Error('Authentication failed. Please check API credentials.');
    } else if (error.response?.status === 413) {
      throw new Error('File too large. Maximum size is 50MB.');
    } else if (error.code === 'ECONNABORTED') {
      throw new Error('Upload timeout. Please try again.');
    } else {
      throw new Error(error.message || 'Upload failed. Please try again.');
    }
  }
};

export const validateFileForPinata = async (file: File): Promise<boolean> => {
  // Check if file exists
  if (!file) {
    throw new Error('No file provided');
  }

  // Check file size (max 10MB)
  const MAX_SIZE = 10 * 1024 * 1024; // 10MB in bytes
  if (file.size > MAX_SIZE) {
    throw new Error('File size too large (max 10MB)');
  }

  // Check file type
  const allowedTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error('Invalid file type. Allowed: JPG, PNG, GIF, WEBP');
  }

  // Check if it's actually an image by trying to load it
  return new Promise((resolve, reject) => {
    const img = new Image();

    img.onload = function () {
      URL.revokeObjectURL(img.src);

      // Check image dimensions (optional - prevent extremely large images)
      const MAX_DIMENSION = 4096; // 4K max
      if (this.width > MAX_DIMENSION || this.height > MAX_DIMENSION) {
        reject(
          new Error(
            `Image dimensions too large (max ${MAX_DIMENSION}x${MAX_DIMENSION})`,
          ),
        );
        return;
      }

      resolve(true);
    };

    img.onerror = function () {
      URL.revokeObjectURL(img.src);
      reject(new Error('Invalid image file'));
    };

    img.src = URL.createObjectURL(file);
  });
};

export const validateAudioFileForPinata = async (
  file: File,
): Promise<boolean> => {
  if (!file) {
    throw new Error('No file provided');
  }

  const MAX_SIZE = 10 * 1024 * 1024; // 10MB
  if (file.size > MAX_SIZE) {
    throw new Error('File size too large (max 10MB)');
  }

  const allowedTypes = [
    'audio/mpeg',
    'audio/mp3',
    'audio/x-m4a',
    'audio/m4a',
    'audio/mp4',
    'audio/wav',
    'audio/aac',
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error('Invalid audio type');
  }

  return true;
};

export const validateVideoFileForPinata = async (
  file: File,
): Promise<boolean> => {
  if (!file) {
    throw new Error('No file provided');
  }

  const MAX_SIZE = 50 * 1024 * 1024; // 50MB
  if (file.size > MAX_SIZE) {
    throw new Error('File size too large (max 50MB)');
  }

  const allowedTypes = [
    'video/mp4',
    'video/quicktime',
    'video/x-matroska',
    'video/webm',
    'video/ogg',
    'video/3gpp',
    'video/3gpp2',
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error('Invalid video type');
  }

  return true;
};

// Helper function to create a File object from a data URL (for web compatibility)
export const dataURLtoFile = (dataurl: string, filename: string): File => {
  const arr = dataurl.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);

  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }

  return new File([u8arr], filename, { type: mime });
};

// Helper function to compress image before upload
export const compressImage = (
  file: File,
  maxWidth: number = 1024,
  quality: number = 0.8,
): Promise<File> => {
  return new Promise((resolve) => {
    // Only attempt compression for image files
    if (!file.type.startsWith('image/')) {
      resolve(file);
      return;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = function () {
      // Calculate new dimensions
      let { width, height } = img;

      if (width > height) {
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
      } else {
        if (height > maxWidth) {
          width = (width * maxWidth) / height;
          height = maxWidth;
        }
      }

      canvas.width = width;
      canvas.height = height;

      // Draw and compress
      ctx?.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            const compressedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          } else {
            resolve(file); // Return original if compression fails
          }
        },
        file.type,
        quality,
      );
    };

    img.onerror = function () {
      // If the file cannot be loaded as an image, return original
      resolve(file);
    };

    img.src = URL.createObjectURL(file);
  });
};
