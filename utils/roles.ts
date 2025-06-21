import { UserRole } from '@/types';

/**
 * Returns a numeric level for a given user role. Higher numbers represent
 * higher privileges.
 */
export const getRoleLevel = (role?: UserRole | string): number => {
  if (!role) return 1;
  if (role === UserRole.SuperAdmin) return 5;
  if (role === UserRole.InternalAdmin) return 4;
  if (role === UserRole.Vendor) return 3;
  if ((role as string).includes('team')) return 2;
  return 1;
};

/**
 * Helper to check if a role is vendor or higher in the hierarchy.
 */
export const isVendorOrAbove = (role?: UserRole | string): boolean => {
  return getRoleLevel(role) >= getRoleLevel(UserRole.Vendor);
};
