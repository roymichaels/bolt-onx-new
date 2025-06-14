// Enhanced service exports with local storage
export { databaseService } from './database/DatabaseService';
export type { DatabaseUser, DatabaseMessage, DatabaseRole } from './database/DatabaseService';

// Auth
export { AuthService } from './auth/AuthService';

// Storage
export { StorageService, STORAGE_KEYS } from './storage';

// Global State
export { globalState } from './globalState';

// Gun.js
export { gun } from './gun';

// Pinata
export { uploadImageToPinata, validateFileForPinata, compressImage } from './pinata';

// Local storage and sync services
export { localDatabase } from './localDatabase';
export { offlineSync } from './offlineSync';
export { dataSync } from './dataSync';

// SEA encryption
export { seaService } from './sea';