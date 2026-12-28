import { useEffect, useState } from "react";
import { Toast } from "./components/Toast.jsx";
import { canAccess, moduleFromHash, modules } from "./config/modules.js";
import { ActivityPage } from "./features/activity/ActivityPage.jsx";
import { useActivity } from "./features/activity/useActivity.js";
import { ChangePasswordModal } from "./features/auth/ChangePasswordModal.jsx";
import { DashboardPage } from "./features/dashboard/DashboardPage.jsx";
import { fetchDashboard } from "./features/dashboard/fetchDashboard.js";
import { InventoryPage } from "./features/inventory/InventoryPage.jsx";
import { PhotoProductsPage } from "./features/inventory/PhotoProductsPage.jsx";
import { useInventory } from "./features/inventory/useInventory.js";
import { OrdersPage } from "./features/orders/OrdersPage.jsx";
import { useSalesOrders } from "./features/orders/useSalesOrders.js";
import { ProductionPage } from "./features/production/ProductionPage.jsx";
import { useProduction } from "./features/production/useProduction.js";
import { PromotionsPage } from "./features/promotions/PromotionsPage.jsx";
import { usePromos } from "./features/promotions/usePromos.js";
import { ReportsPage } from "./features/reports/ReportsPage.jsx";
import { useSalesReport } from "./features/reports/useSalesReport.js";
import { MaintenancePage } from "./features/maintenance/MaintenancePage.jsx";
import { BankAccountsCard } from "./features/settings/BankAccountsCard.jsx";
import { KhqrCard } from "./features/settings/KhqrCard.jsx";
import { PaymentSettingsPage } from "./features/settings/PaymentSettingsPage.jsx";
import { SettingsPage } from "./features/settings/SettingsPage.jsx";
import { defaultAppSettings, useSettings } from "./features/settings/useSettings.js";
import { SupportPage } from "./features/support/SupportPage.jsx";
import { useHelperBot } from "./features/support/useHelperBot.js";
import { useSupport } from "./features/support/useSupport.js";
import { UserAccessPage } from "./features/users/UserAccessPage.jsx";
import { useTeam } from "./features/users/useTeam.js";
import { useConfirm } from "./hooks/useConfirm.jsx";
import { useMountEffect } from "./hooks/useMountEffect.js";
import { useResource } from "./hooks/useResource.js";
import { useToast } from "./hooks/useToast.js";
import { Sidebar } from "./layout/Sidebar.jsx";
import { Topbar } from "./layout/Topbar.jsx";

/**
 * The signed-in application. It is unmounted on sign-out, which discards all loaded data.
 * Wires the feature hooks together and picks the screen to show.
 */
export function Workspace({ user, onUserSaved, onLogout }) {
  const [currentView, setCurrentView] = useState(() => moduleFromHash(user, window.location.hash)?.view ?? "Dashboard");
  const [changingPassword, setChangingPassword] = useState(false);
  const { toast, notify, dismiss } = useToast();
  const { confirm, dialog: confirmDialog } = useConfirm();

  const inventory = useInventory({ notify, confirm });
  const settings = useSettings(notify);
  const support = useSupport(notify);
  const helperBot = useHelperBot({ notify, confirm });
  const promos = usePromos({ notify, confirm });
  const salesReport = useSalesReport();
  const activity = useActivity({ active: currentView === "Activity" });
  const team = useTeam({ notify, confirm, onSaved: onUserSaved });

  // Production and orders move stock, so they refresh inventory (if the user may see it).
  const onStockChanged = () => (user.permissions.INVENTORY ? inventory.refresh() : Promise.resolve());
  const production = useProduction({ notify, confirm, onStockChanged });
  const salesOrders = useSalesOrders({
    notify,
    confirm,
    onStockChanged,
    onFulfillFailed: () => (user.permissions.INVENTORY ? inventory.load() : Promise.resolve()),
  });

  // The dashboard loads everything at once and shares the results with the other screens.
  const dashboard = useResource(
    async () => {
      const data = await fetchDashboard(user);
      inventory.setData(data.products);
      salesOrders.setData(data.orders);
      production.setData(data.productionOrders);
      support.setData(data.tickets);
      settings.setData(data.settings);
      if (data.settings) settings.setError("");
      return data;
    },
    { initialLoading: true },
  );

  const loaders = {
    Dashboard: dashboard.load,
    Inventory: inventory.load,
    "Add by photo": inventory.load,
    Production: production.load,
    Order: salesOrders.load,
    Promotions: promos.load,
    "User Access": team.load,
    Support: () => Promise.all([support.load(), helperBot.load()]),
    Setting: settings.load,
    "Inventory alerts": settings.load,
    Maintenance: settings.load,
  };

  /** Shows a screen and refreshes its data. */
  function show(view) {
    setCurrentView(view);
    loaders[view]?.();
  }

  function navigate(view) {
    const module = modules.find((candidate) => candidate.view === view);
    if (!module || !canAccess(user, module)) return;
    window.history.pushState(null, "", `#${module.slug}`);
    show(view);
  }

  useMountEffect(() => {
    // The dashboard load also provides the data other screens share.
    dashboard.load();
    if (currentView !== "Dashboard") loaders[currentView]?.();
  });

  // Browser back and forward buttons.
  useEffect(() => {
    const onPopState = () => show(moduleFromHash(user, window.location.hash)?.view ?? "Dashboard");
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  });

  const currentLabel = modules.find((module) => module.view === currentView).label;

  async function logout() {
    await onLogout();
    window.history.replaceState(null, "", window.location.pathname);
  }

  const screens = {
    Dashboard: () => <DashboardPage dashboard={dashboard} onNavigate={navigate} />,
    Inventory: () => (
      <InventoryPage
        inventory={inventory}
        defaultThreshold={settings.data?.defaultLowStockThreshold ?? defaultAppSettings.defaultLowStockThreshold}
      />
    ),
    "Add by photo": () => (
      <PhotoProductsPage
        inventory={inventory}
        defaultThreshold={settings.data?.defaultLowStockThreshold ?? defaultAppSettings.defaultLowStockThreshold}
      />
    ),
    Production: () => <ProductionPage products={inventory.items} production={production} />,
    Order: () => <OrdersPage products={inventory.items} salesOrders={salesOrders} business={settings.data} />,
    Promotions: () => <PromotionsPage promos={promos} />,
    Report: () => <ReportsPage salesReport={salesReport} />,
    Activity: () => <ActivityPage activity={activity} />,
    "User Access": () => <UserAccessPage team={team} currentUserId={user.id} />,
    Support: () => <SupportPage support={support} helperBot={helperBot} />,
    Setting: () => <SettingsPage key="business" section="business" settings={settings} />,
    "Inventory alerts": () => <SettingsPage key="inventory" section="inventory" settings={settings} />,
    "KHQR payment": () => <PaymentSettingsPage title="KHQR payment" card={<KhqrCard />} />,
    "Bank accounts": () => <PaymentSettingsPage title="Bank accounts" card={<BankAccountsCard />} />,
    Maintenance: () => <MaintenancePage settings={settings} />,
  };

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        currentView={currentView}
        businessName={settings.data?.businessName || defaultAppSettings.businessName}
        onNavigate={navigate}
      />
      <main className="main">
        <Topbar user={user} title={currentLabel} onChangePassword={() => setChangingPassword(true)} onLogout={logout} />
        {screens[currentView]()}
      </main>
      {changingPassword && (
        <ChangePasswordModal onChanged={() => notify("Password changed")} onClose={() => setChangingPassword(false)} />
      )}
      {confirmDialog}
      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  );
}
