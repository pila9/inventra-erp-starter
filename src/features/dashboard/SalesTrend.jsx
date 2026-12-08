import { formatMoney, formatShortDay } from "../../utils/format.js";
import { DashboardCard, DashboardEmpty } from "./DashboardCard.jsx";

export function SalesTrend({ allowed, days, inventoryValue, onViewReport }) {
  const maxRevenue = Math.max(1, ...days.map((day) => day.revenue));

  function renderChart() {
    if (!allowed)
      return <DashboardEmpty title="Sales trend unavailable" message="Your account does not have report access." />;
    if (!days.length)
      return (
        <DashboardEmpty title="No fulfilled sales yet" message="Sales will appear here after orders are fulfilled." />
      );
    return (
      <div className="dashboard-chart" role="img" aria-label="Daily sales revenue over the last 14 days">
        {days.map((day) => (
          <div
            className="dashboard-chart-column"
            key={day.date}
            title={`${day.date}: ${formatMoney(day.revenue)} · ${day.orders} orders`}
          >
            <div className="dashboard-chart-track">
              <span style={{ height: `${day.revenue ? Math.max(4, (day.revenue / maxRevenue) * 100) : 0}%` }} />
            </div>
            <small>{formatShortDay(day.date)}</small>
          </div>
        ))}
      </div>
    );
  }

  return (
    <DashboardCard
      className="dashboard-sales-card"
      title="Sales trend"
      description={`Daily revenue over the last 14 days · inventory value ${inventoryValue}`}
      linkLabel="View report"
      onLink={allowed ? onViewReport : undefined}
    >
      {renderChart()}
    </DashboardCard>
  );
}
