import axios from 'axios';

const PINATA_JWT = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiI1NTQ3MTEzOS1hOWUzLTQxZTgtYTVlZS0xMmFlZDdjODYzMWIiLCJlbWFpbCI6InJveW1pY2hhZWxzZG90Y29tQHBtLm1lIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsInBpbl9wb2xpY3kiOnsicmVnaW9ucyI6W3siZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiRlJBMSJ9LHsiZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiTllDMSJ9XSwidmVyc2lvbiI6MX0sIm1mYV9lbmFibGVkIjpmYWxzZSwic3RhdHVzIjoiQUNUSVZFIn0sImF1dGhlbnRpY2F0aW9uVHlwZSI6InNjb3BlZEtleSIsInNjb3BlZEtleUtleSI6IjdhZWY0ZDlkYjc0ZTY4YjJkYWE5Iiwic2NvcGVkS2V5U2VjcmV0IjoiZTE1YjgwNGQ1OTRlZmYyOTFkZjYxYjkzYWNkYzRhNjBiN2VlODMxODgzNTM5MjNmZTc3MWZkMTc0YThkNTAxNyIsImV4cCI6MTc3ODQ0MzI2NH0.vORfX1_OuoMyweixAVwEGdd969ji3vYzIzw1VtDsxU8";

export const uploadImageToPinata = async (file: File): Promise<string | null> => {
  const formData = new FormData();
  formData.append('file', file);

  try {
    const res = await axios.post(
      'https://api.pinata.cloud/pinning/pinFileToIPFS',
      formData,
      {
        maxBodyLength: Infinity,
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${PINATA_JWT}`,
        },
      }
    );

    return `https://gateway.pinata.cloud/ipfs/${res.data.IpfsHash}`;
  } catch (err: any) {
    console.error('Pinata upload failed:', err.response?.data || err.message);
    return null;
  }
};

export const validateFileForPinata = (file: File): Promise<boolean> => {
  // Check if file exists
  if (!file) throw new Error('No file provided');

  // Check file size (max 10MB)
  const MAX_SIZE = 10 * 1024 * 1024; // 10MB in bytes
  if (file.size > MAX_SIZE) {
    throw new Error('File size too large (max 10MB)');
  }

  // Check file type
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'video/mp4',
    'video/quicktime',
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error('Invalid file type. Allowed: JPG, PNG, GIF, WEBP, MP4');
  }

  // For videos, check duration if possible
  if (file.type === 'video/mp4' || file.type === 'video/quicktime') {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';

      video.onloadedmetadata = function () {
        window.URL.revokeObjectURL(video.src);
        if (this.duration > 60) {
          // 60 seconds max
          reject(new Error('Video must be shorter than 60 seconds'));
        }
        resolve(true);
      };

      video.onerror = function () {
        reject(new Error('Failed to load video metadata'));
      };

      video.src = URL.createObjectURL(file);
    });
  }

  return Promise.resolve(true);
};