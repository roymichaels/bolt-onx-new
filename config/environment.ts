const defaultPeers = [
  'https://gun-manhattan.herokuapp.com/gun',
  'https://relay.129.153.59.37.nip.io/gun',
  'https://relay.peer.ooo/gun',
  'https://peer.wallie.io/gun',
];

const envPeers =
  process.env.EXPO_PUBLIC_GUN_PEERS || process.env.GUN_PEERS || '';

const DEV =
  typeof __DEV__ !== 'undefined'
    ? __DEV__
    : process.env.NODE_ENV !== 'production';

export const ENV = {
  // App configuration
  APP_NAME: 'UNDERGROUND',
  APP_VERSION: '1.0.0',

  // API configuration
  API_TIMEOUT: 10000,
  // Gun.js configuration
  GUN_PEERS: envPeers
    ? envPeers
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
    : defaultPeers,

  // Storage configuration
  STORAGE_PREFIX: 'app_',
  CACHE_DURATION: 5 * 60 * 1000, // 5 minutes

  // UI configuration
  ANIMATION_DURATION: 300,
  DEBOUNCE_DELAY: 500,

  // Web Push configuration
  WEB_PUSH_PUBLIC_KEY: process.env.WEB_PUSH_PUBLIC_KEY || '',

  // Matrix configuration
  MATRIX_HOMESERVER:
    process.env.EXPO_PUBLIC_MATRIX_HOMESERVER ||
    process.env.MATRIX_HOMESERVER ||
    '',
  USE_MATRIX_AUTH:
    (process.env.EXPO_PUBLIC_USE_MATRIX_AUTH || process.env.USE_MATRIX_AUTH) ===
    'true',

  // Development flags
  DEBUG_MODE: DEV,
  ENABLE_LOGGING: DEV,
  ENABLE_PERFORMANCE_MONITORING: false,
};

export const isDevelopment = (): boolean => ENV.DEBUG_MODE;
export const isProduction = (): boolean => !ENV.DEBUG_MODE;
