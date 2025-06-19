export interface AdminRole {
  role: 'superadmin' | 'admin' | 'business' | 'community' | 'client' | 'vip' | 'customer' | 'driver' | 'user';
  status: 'active' | 'suspended' | 'banned';
  permissions: string[];
  grantedAt: string;
  grantedBy: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface UserStatus {
  status: 'active' | 'suspended' | 'banned';
  reason?: string;
  suspendedUntil?: string;
  actionBy?: string;
  actionAt?: string;
}

export interface AdminUser extends User {
  adminRole: AdminRole;
  userStatus: UserStatus;
  roleLevel: number;
  roleCategory: string;
}