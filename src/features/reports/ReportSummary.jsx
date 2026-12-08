import { Boxes, FileSpreadsheet, ShoppingCart, TrendingUp } from "lucide-react";
import { StatCard } from "../../components/Page.jsx";
import { formatMoney } from "../../utils/format.js";

export function ReportSummary({ summary }) {
  return (
    <div className="production-summary report-summary">
      <StatCard icon={TrendingUp} tone="completed-icon" label="Sales revenue" value={formatMoney(summary.revenue)} />
      <StatCard icon={ShoppingCart} label="Fulfilled orders" value={summary.orderCount} />
      <StatCard icon={Boxes} tone="planned-icon" label="Units sold" value={summary.unitsSold} />
      <StatCard icon={FileSpreadsheet} label="Average order" value={formatMoney(summary.averageOrderValue)} />
    </div>
  );
}
