// Role-Based Access Control (RBAC) utilities
import { Role } from "@prisma/client";

export { Role };

export type Permission =
  | "VIEW_DASHBOARD"
  | "MANAGE_PRODUCTS"
  | "MANAGE_CATEGORIES"
  | "MANAGE_SUPPLIERS"
  | "MANAGE_SALES"
  | "VIEW_SALES"
  | "MANAGE_USERS"
  | "VIEW_REPORTS"
  | "MANAGE_INVENTORY";

// Define permissions for each role
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [Role.ADMIN]: [
    "VIEW_DASHBOARD",
    "MANAGE_PRODUCTS",
    "MANAGE_CATEGORIES",
    "MANAGE_SUPPLIERS",
    "MANAGE_SALES",
    "VIEW_SALES",
    "MANAGE_USERS",
    "VIEW_REPORTS",
    "MANAGE_INVENTORY",
  ],
  [Role.MANAGER]: [
    "VIEW_DASHBOARD",
    "MANAGE_PRODUCTS",
    "MANAGE_CATEGORIES",
    "MANAGE_SUPPLIERS",
    "VIEW_SALES",
    "VIEW_REPORTS",
    "MANAGE_INVENTORY",
  ],
  [Role.CASHIER]: ["VIEW_DASHBOARD", "MANAGE_SALES", "VIEW_SALES"],
};

export function hasPermission(userRole: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[userRole]?.includes(permission) || false;
}

export function hasAnyPermission(
  userRole: Role,
  permissions: Permission[]
): boolean {
  return permissions.some((permission) => hasPermission(userRole, permission));
}

export function hasAllPermissions(
  userRole: Role,
  permissions: Permission[]
): boolean {
  return permissions.every((permission) => hasPermission(userRole, permission));
}

// Helper to get role display name
export function getRoleDisplayName(role: Role): string {
  switch (role) {
    case Role.ADMIN:
      return "Administrator";
    case Role.MANAGER:
      return "Manager";
    case Role.CASHIER:
      return "Cashier";
    default:
      return "Unknown";
  }
}

// Helper to get role badge color
export function getRoleBadgeColor(role: Role): string {
  switch (role) {
    case Role.ADMIN:
      return "bg-red-100 text-red-800";
    case Role.MANAGER:
      return "bg-blue-100 text-blue-800";
    case Role.CASHIER:
      return "bg-green-100 text-green-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}
