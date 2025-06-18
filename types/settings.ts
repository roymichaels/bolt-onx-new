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
