import {
  Bell,
  Boxes,
  Camera,
  CircleHelp,
  ClipboardList,
  Landmark,
  LayoutDashboard,
  Package,
  QrCode,
  ScrollText,
  Settings,
  Tag,
  Users,
  Wrench,
} from "lucide-react";

/**
 * The sidebar and the permission rules for every screen.
 * To add a screen: add a line here, then render it in `Workspace.jsx`.
 */
export const modules = [
  { view: "Dashboard", label: "Dashboard", slug: "dashboard", icon: LayoutDashboard, permission: "DASHBOARD" },
  { view: "Inventory", label: "Inventory", slug: "inventory", icon: Package, permission: "INVENTORY" },
  { view: "Add by photo", label: "Add by photo", slug: "add-by-photo", icon: Camera, permission: "INVENTORY" },
  { view: "Production", label: "Production", slug: "production", icon: ClipboardList, permission: "PRODUCTION" },
  { view: "Order", label: "Orders", slug: "orders", icon: Boxes, permission: "ORDERS" },
  { view: "Promotions", label: "Promotions", slug: "promotions", icon: Tag, permission: "PROMOTIONS" },
  { view: "Report", label: "Reports", slug: "reports", icon: LayoutDashboard, permission: "REPORTS" },
  { view: "User Access", label: "User Access", slug: "users", icon: Users, permission: "USER_ACCESS", adminOnly: true },
  {
    view: "Activity",
    label: "Activity log",
    slug: "activity",
    icon: ScrollText,
    permission: "USER_ACCESS",
    adminOnly: true,
  },
  { view: "Support", label: "Support", slug: "support", icon: CircleHelp, permission: "SUPPORT" },
  // Settings and its sub-menu: the screens with `parent: "Setting"` are listed under it.
  {
    view: "Setting",
    label: "Settings",
    subLabel: "Business profile",
    slug: "settings",
    icon: Settings,
    permission: "SETTINGS",
  },
  ...[
    { view: "Inventory alerts", slug: "settings-inventory", icon: Bell },
    { view: "KHQR payment", slug: "settings-khqr", icon: QrCode },
    { view: "Bank accounts", slug: "settings-banks", icon: Landmark },
    { view: "Maintenance", slug: "maintenance", icon: Wrench },
  ].map((module) => ({ ...module, label: module.view, parent: "Setting", permission: "SETTINGS" })),
];

export function canAccess(user, { permission, adminOnly }) {
  return Boolean(user?.permissions[permission]) && (!adminOnly || user.role === "ADMIN");
}

/** The module named by the address bar (e.g. `#orders`), if the user may open it. */
export function moduleFromHash(user, hash) {
  return modules.find((module) => `#${module.slug}` === hash && canAccess(user, module));
}
