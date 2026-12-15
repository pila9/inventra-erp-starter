export const userModules = [
  { key: "DASHBOARD", label: "Dashboard" },
  { key: "INVENTORY", label: "Inventory" },
  { key: "PRODUCTION", label: "Production" },
  { key: "ORDERS", label: "Orders" },
  { key: "PROMOTIONS", label: "Promotions" },
  { key: "REPORTS", label: "Reports" },
  { key: "USER_ACCESS", label: "User access" },
  { key: "SUPPORT", label: "Support" },
  { key: "SETTINGS", label: "Settings" },
];

/** Keep in sync with `server/src/constants/access.ts`. */
export const defaultRolePermissions = {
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
