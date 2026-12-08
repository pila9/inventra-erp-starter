import { EmptyState } from "../../components/Feedback.jsx";
import { CardHeader } from "../../components/Page.jsx";
import { formatMoney, formatShortDay } from "../../utils/format.js";

export function DailySalesChart({ days }) {
  const maxRevenue = Math.max(1, ...days.map((day) => day.revenue));

  return (
    <section className="production-card report-chart-card">
      <CardHeader title="Daily sales" description="Revenue from orders fulfilled in the selected range." />
      {days.length ? (
        <div className="daily-chart" role="img" aria-label={`Daily sales chart showing ${days.length} days`}>
          {days.map((day) => (
            <div
              className="chart-column"
              key={day.date}
              title={`${day.date}: ${formatMoney(day.revenue)} · ${day.orders} orders`}
            >
              <span className="chart-value">{day.revenue ? `$${day.revenue.toFixed(0)}` : ""}</span>
              <div className="chart-bar-track">
                <div
                  className="chart-bar"
                  style={{ height: `${day.revenue ? Math.max(5, (day.revenue / maxRevenue) * 100) : 0}%` }}
                />
              </div>
              <small>{formatShortDay(day.date)}</small>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="No sales in this period" message="Fulfilled orders will appear here." />
      )}
    </section>
  );
}
