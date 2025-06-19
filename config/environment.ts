export const ENV = {
  // App configuration
  APP_NAME: 'UNDERGROUND',
  APP_VERSION: '1.0.0',

  // API configuration
  API_TIMEOUT: 10000,
  // Gun.js configuration
  GUN_PEERS: [
    'https://gun-manhattan.herokuapp.com/gun',
    'https://relay.129.153.59.37.nip.io/gun',
    'https://relay.peer.ooo/gun',
    'https://peer.wallie.io/gun',
  ],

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
