import { useState } from "react";
import { Check } from "lucide-react";
import { canAccess, modules } from "./config/modules.js";
import { DashboardPage } from "./features/dashboard/DashboardPage.jsx";
import { fetchDashboard } from "./features/dashboard/fetchDashboard.js";
import { InventoryPage } from "./features/inventory/InventoryPage.jsx";
import { useInventory } from "./features/inventory/useInventory.js";
import { OrdersPage } from "./features/orders/OrdersPage.jsx";
import { useSalesOrders } from "./features/orders/useSalesOrders.js";
import { ProductionPage } from "./features/production/ProductionPage.jsx";
import { useProduction } from "./features/production/useProduction.js";
import { ReportsPage } from "./features/reports/ReportsPage.jsx";
import { useSalesReport } from "./features/reports/useSalesReport.js";
import { SettingsPage } from "./features/settings/SettingsPage.jsx";
import { defaultAppSettings, useSettings } from "./features/settings/useSettings.js";
import { SupportPage } from "./features/support/SupportPage.jsx";
import { useSupport } from "./features/support/useSupport.js";
import { UserAccessPage } from "./features/users/UserAccessPage.jsx";
import { useTeam } from "./features/users/useTeam.js";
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
  const [currentView, setCurrentView] = useState("Dashboard");
  const [notice, notify] = useToast();

  const inventory = useInventory(notify);
  const settings = useSettings(notify);
  const support = useSupport(notify);
  const salesReport = useSalesReport();
  const team = useTeam({ notify, onSaved: onUserSaved });

  // Production and orders move stock, so they refresh inventory (if the user may see it).
  const onStockChanged = () => (user.permissions.INVENTORY ? inventory.refresh() : Promise.resolve());
  const production = useProduction({ notify, onStockChanged });
  const salesOrders = useSalesOrders({
    notify,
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

  useMountEffect(dashboard.load);

  const loaders = {
    Dashboard: dashboard.load,
    Inventory: inventory.load,
    Production: production.load,
    Order: salesOrders.load,
    "User Access": team.load,
    Support: support.load,
    Setting: settings.load,
  };

  function navigate(view) {
    const module = modules.find((candidate) => candidate.view === view);
    if (!module || !canAccess(user, module)) return;
    setCurrentView(view);
    loaders[view]?.();
  }

  const screens = {
    Dashboard: () => <DashboardPage dashboard={dashboard} onNavigate={navigate} />,
    Inventory: () => (
      <InventoryPage
        inventory={inventory}
        defaultThreshold={settings.data?.defaultLowStockThreshold ?? defaultAppSettings.defaultLowStockThreshold}
      />
    ),
    Production: () => <ProductionPage products={inventory.items} production={production} />,
    Order: () => <OrdersPage products={inventory.items} salesOrders={salesOrders} />,
    Report: () => <ReportsPage salesReport={salesReport} />,
    "User Access": () => <UserAccessPage team={team} currentUserId={user.id} />,
    Support: () => <SupportPage support={support} />,
    Setting: () => <SettingsPage settings={settings} />,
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
        <Topbar user={user} currentView={currentView} onLogout={onLogout} />
        {screens[currentView]()}
      </main>
      {notice && (
        <div className="toast" role="status">
          <Check size={16} />
          {notice}
        </div>
      )}
    </div>
  );
}
