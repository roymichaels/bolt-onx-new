export interface SystemSettings {
  enablePushNotifications: boolean;
  notifyNewUsers: boolean;
  notifyReports: boolean;
  allowPublicProfiles: boolean;
  allowUserSearching: boolean;
  allowExplicitContent: boolean;
  requireContentApproval: boolean;
  maxImagesPerPost: number;
  maxCharactersPerPost: number;
  maintenanceMode: boolean;
  darkMode: boolean;
  debugMode: boolean;
  analyticsEnabled: boolean;
  updatedAt?: string;
}

export interface NotificationSettings {
  push: boolean;
  email: boolean;
  inApp: boolean;
  quietHours?: {
    start: number; // hour in 0-23
    end: number; // hour in 0-23
  };
}

export interface VendorSettings {
  acceptOrders: boolean;
  enableChat: boolean;
  updatedAt?: string;
}

export interface DriverSettings {
  isAvailable: boolean;
  autoAcceptDeliveries: boolean;
  updatedAt?: string;
}

export interface PrivacySettings {
  showOnlineStatus: boolean;
  showLastSeen: boolean;
  showAvatar: boolean;
  updatedAt?: string;
}
