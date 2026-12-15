export const accessModules = [
  "DASHBOARD",
  "INVENTORY",
  "PRODUCTION",
  "ORDERS",
  "PROMOTIONS",
  "REPORTS",
  "USER_ACCESS",
  "SUPPORT",
  "SETTINGS",
] as const;

export type AccessModule = (typeof accessModules)[number];
export type UserRole = "ADMIN" | "MANAGER" | "STAFF";
export type UserStatus = "ACTIVE" | "INVITED" | "DISABLED";
export type Permissions = Record<AccessModule, boolean>;

/** Keep in sync with `src/constants/access.js` on the frontend. */
export const roleDefaults: Record<UserRole, Permissions> = {
  ADMIN: {
    DASHBOARD: true,
    INVENTORY: true,
    PRODUCTION: true,
    ORDERS: true,
    PROMOTIONS: true,
    REPORTS: true,
    USER_ACCESS: true,
    SUPPORT: true,
    SETTINGS: true,
  },
  MANAGER: {
    DASHBOARD: true,
    INVENTORY: true,
    PRODUCTION: true,
    ORDERS: true,
    PROMOTIONS: true,
    REPORTS: true,
    USER_ACCESS: false,
    SUPPORT: true,
    SETTINGS: true,
  },
  STAFF: {
    DASHBOARD: true,
    INVENTORY: true,
    PRODUCTION: false,
    ORDERS: true,
    PROMOTIONS: false,
    REPORTS: false,
    USER_ACCESS: false,
    SUPPORT: true,
    SETTINGS: false,
  },
};
