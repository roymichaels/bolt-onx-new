export const ENV = {
  // App configuration
  APP_NAME: 'UNDERGROUND',
  APP_VERSION: '1.0.0',

  // API configuration
  API_URL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000',
  API_TIMEOUT: 10000,

  // Sentry configuration
  SENTRY_DSN:
    process.env.EXPO_PUBLIC_SENTRY_DSN ||
    'https://c7f3bc3d200b434d680882edb03e96a0@o4508588307644416.ingest.de.sentry.io/4509522588205136',

  // Gun.js configuration
  GUN_PEERS: [
    'https://gun-manhattan.herokuapp.com/gun',
    'https://relay.129.153.59.37.nip.io/gun',
    'https://relay.peer.ooo/gun',
    'https://peer.wallie.io/gun',
  ],

  // Web push notifications
  WEB_PUSH_PUBLIC_KEY: process.env.WEB_PUSH_PUBLIC_KEY || '',

  // Storage configuration
  STORAGE_PREFIX: 'app_',
  CACHE_DURATION: 5 * 60 * 1000, // 5 minutes

  // UI configuration
  ANIMATION_DURATION: 300,
  DEBOUNCE_DELAY: 500,

  // Development flags
  DEBUG_MODE: __DEV__,
  ENABLE_LOGGING: __DEV__,
  ENABLE_PERFORMANCE_MONITORING: false,
};

export const isDevelopment = (): boolean => ENV.DEBUG_MODE;
export const isProduction = (): boolean => !ENV.DEBUG_MODE;
