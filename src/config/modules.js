import { Boxes, CircleHelp, ClipboardList, LayoutDashboard, Package, Settings, Users } from "lucide-react";

/**
 * The sidebar and the permission rules for every screen.
 * To add a screen: add a line here, then render it in `Workspace.jsx`.
 */
export const modules = [
  { view: "Dashboard", icon: LayoutDashboard, permission: "DASHBOARD" },
  { view: "Inventory", icon: Package, permission: "INVENTORY" },
  { view: "Production", icon: ClipboardList, permission: "PRODUCTION" },
  { view: "Order", icon: Boxes, permission: "ORDERS" },
  { view: "Report", icon: LayoutDashboard, permission: "REPORTS" },
  { view: "User Access", icon: Users, permission: "USER_ACCESS", adminOnly: true },
  { view: "Support", icon: CircleHelp, permission: "SUPPORT" },
  { view: "Setting", icon: Settings, permission: "SETTINGS" },
];

export function canAccess(user, { permission, adminOnly }) {
  return Boolean(user?.permissions[permission]) && (!adminOnly || user.role === "ADMIN");
}
