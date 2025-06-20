const data: Record<string, any> = {};

export const StorageService = {
  set: jest.fn(async (k: string, v: any) => {
    data[k] = v;
  }),
  get: jest.fn(async (k: string) => data[k] ?? null),
  remove: jest.fn(async (k: string) => {
    delete data[k];
  }),
  clear: jest.fn(async () => {
    Object.keys(data).forEach((key) => delete data[key]);
  }),
};

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  TOKEN_EXPIRES_AT: 'auth_token_expires',
  CURRENT_USER: 'current_user',
  LAST_TENANT: 'last_tenant',
  DEVICE_ID: 'device_id',
};

export function __resetStorage() {
  Object.keys(data).forEach((k) => delete data[k]);
}

export const __storageData = data;
