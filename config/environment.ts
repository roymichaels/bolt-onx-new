const defaultIpfsSwarm = [
  '/dns4/wrtc-star1.par.dwebops.pub/tcp/443/wss/p2p-webrtc-star',
];

const envIpfsSwarm =
  process.env.EXPO_PUBLIC_IPFS_SWARM_ADDRESSES || process.env.IPFS_SWARM_ADDRESSES || '';

export const ENV = {
  // App configuration
  APP_NAME: 'UNDERGROUND',
  APP_VERSION: '1.0.0',

  // API configuration
  API_TIMEOUT: 10000,
  // IPFS configuration
  IPFS_SWARM_ADDRESSES: envIpfsSwarm
    ? envIpfsSwarm
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
    : defaultIpfsSwarm,

  // Storage configuration
  STORAGE_PREFIX: 'app_',
  CACHE_DURATION: 5 * 60 * 1000, // 5 minutes

  // UI configuration
  ANIMATION_DURATION: 300,
  DEBOUNCE_DELAY: 500,

  // Web Push configuration
  WEB_PUSH_PUBLIC_KEY: process.env.WEB_PUSH_PUBLIC_KEY || '',

  // Development flags
  DEBUG_MODE: __DEV__,
  ENABLE_LOGGING: __DEV__,
  ENABLE_PERFORMANCE_MONITORING: false,
};

export const isDevelopment = (): boolean => ENV.DEBUG_MODE;
export const isProduction = (): boolean => !ENV.DEBUG_MODE;
