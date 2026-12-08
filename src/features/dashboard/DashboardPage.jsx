import { CircleAlert, Package, RefreshCw, ShoppingCart, TrendingUp } from "lucide-react";
import { ErrorBanner, LoadingState } from "../../components/Feedback.jsx";
import { PageHeading } from "../../components/Page.jsx";
import { formatMoney } from "../../utils/format.js";
import { Operations } from "./Operations.jsx";
import { RecentOrders, RecentTickets } from "./RecentActivity.jsx";
import { SalesTrend } from "./SalesTrend.jsx";
import { StatTile } from "./StatTile.jsx";

export function DashboardPage({ dashboard, onNavigate }) {
  const { data, loading, error, load } = dashboard;
  const refresh = () => load();

  if (loading && !data) {
    return (
      <section className="content">
        <LoadingState className="dashboard-loading" label="Loading business overview…" />
      </section>
    );
  }
  if (error && !data) {
    return (
      <section className="content">
        <PageHeading
          className="dashboard-heading"
          title="Dashboard"
          description="Your business overview at a glance."
        />
        <ErrorBanner onRetry={refresh}>{error}</ErrorBanner>
      </section>
    );
  }

  const { products = [], orders = [], productionOrders = [], tickets = [], report, permissions = {} } = data || {};
  const lowStock = products.filter((product) => product.stock <= product.lowStockThreshold);
  const stockUnits = products.reduce((total, product) => total + product.stock, 0);
  const inventoryValue = products.reduce((total, product) => total + product.stock * product.unitPrice, 0);
  const pendingOrders = orders.filter((order) => order.status === "OPEN" || order.status === "PROCESSING");
  const goTo = (view) => () => onNavigate(view);

  return (
    <section className="content">
      <div className="page-heading dashboard-heading">
        <div className="dashboard-heading-row">
          <div>
            <div className="title-line">
              <h1>Dashboard</h1>
              <span className="inventory-count">Business overview</span>
            </div>
            <p>Monitor inventory, sales, production, and customer support.</p>
          </div>
          <button className="secondary-button dashboard-refresh" type="button" onClick={refresh} disabled={loading}>
            <RefreshCw size={15} className={loading ? "refresh-spinning" : ""} />
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {error && (
        <ErrorBanner className="dashboard-inline-error" onRetry={refresh}>
          Some dashboard data could not be refreshed: {error}
        </ErrorBanner>
      )}

      <div className="dashboard-stats">
        <StatTile
          allowed={permissions.INVENTORY}
          onClick={goTo("Inventory")}
          icon={Package}
          label="Inventory items"
          value={products.length}
          detail={`${stockUnits.toLocaleString()} units in stock`}
          deniedDetail="No inventory access"
        />
        <StatTile
          allowed={permissions.INVENTORY}
          onClick={goTo("Inventory")}
          icon={CircleAlert}
          tone={lowStock.length ? "planned-icon" : "completed-icon"}
          label="Low / out of stock"
          value={lowStock.length}
          detail={`${products.filter((product) => product.stock <= 0).length} out of stock`}
          deniedDetail="No inventory access"
        />
        <StatTile
          allowed={permissions.REPORTS}
          onClick={goTo("Report")}
          icon={TrendingUp}
          tone="completed-icon"
          label="Sales · last 14 days"
          value={formatMoney(report?.summary.revenue || 0)}
          detail={`${report?.summary.orderCount || 0} fulfilled orders`}
          deniedDetail="No report access"
        />
        <StatTile
          allowed={permissions.ORDERS}
          onClick={goTo("Order")}
          icon={ShoppingCart}
          tone="planned-icon"
          label="Orders to fulfill"
          value={pendingOrders.length}
          detail="Open or processing"
          deniedDetail="No order access"
        />
      </div>

      <div className="dashboard-grid">
        <SalesTrend
          allowed={permissions.REPORTS}
          days={report?.daily || []}
          inventoryValue={permissions.INVENTORY ? formatMoney(inventoryValue) : "restricted"}
          onViewReport={goTo("Report")}
        />
        <Operations
          permissions={permissions}
          plannedCount={productionOrders.filter((order) => order.status === "PLANNED").length}
          ticketCount={tickets.filter((ticket) => ticket.status !== "RESOLVED").length}
          lowStockCount={lowStock.length}
          onNavigate={onNavigate}
        />
        {permissions.ORDERS && <RecentOrders orders={orders.slice(0, 5)} onOpen={goTo("Order")} />}
        {permissions.SUPPORT && <RecentTickets tickets={tickets.slice(0, 4)} onOpen={goTo("Support")} />}
      </div>
    </section>
  );
}
