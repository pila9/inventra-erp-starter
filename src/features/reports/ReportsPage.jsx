import { useState } from "react";
import { Download, TrendingUp } from "lucide-react";
import { ErrorBanner, FormError, LoadingState } from "../../components/Feedback.jsx";
import { PageHeading } from "../../components/Page.jsx";
import { useMountEffect } from "../../hooks/useMountEffect.js";
import { downloadCsv } from "../../utils/csv.js";
import { lastDays } from "../../utils/date.js";
import { AnalysisSection } from "./AnalysisSection.jsx";
import { DailySalesChart } from "./DailySalesChart.jsx";
import { OrderDetailsTable } from "./OrderDetailsTable.jsx";
import { ReportSummary } from "./ReportSummary.jsx";
import { TopProducts } from "./TopProducts.jsx";

const csvColumns = [
  ["Order number", "orderNumber"],
  ["Fulfilled date", "fulfilledAt"],
  ["Customer", "customer"],
  ["Product", "productName"],
  ["SKU", "sku"],
  ["Quantity", "quantity"],
  ["Unit price", "unitPrice"],
  ["Line total", "lineTotal"],
];

export function ReportsPage({ salesReport }) {
  const { data: report, loading, error, load } = salesReport;
  const [range, setRange] = useState(() => lastDays(30));
  const [rangeError, setRangeError] = useState("");
  const { from, to } = range;
  const reload = () => load(from, to);

  useMountEffect(reload);

  function applyRange(event) {
    event.preventDefault();
    setRangeError("");
    if (!from || !to || from > to) {
      setRangeError("Choose a valid date range. The start date must be on or before the end date.");
      return;
    }
    reload();
  }

  const exportCsv = () => downloadCsv(`sales-report-${report.from}-to-${report.to}.csv`, csvColumns, report.orderRows);
  const setDate = (field) => (event) => setRange((current) => ({ ...current, [field]: event.target.value }));

  return (
    <section className="content">
      <PageHeading
        className="report-heading"
        title="Reports"
        badge="Sales overview"
        description="Review fulfilled sales, daily revenue, and your best-selling products."
      />
      <form className="report-filter" onSubmit={applyRange}>
        <label>
          From
          <input
            aria-label="Report start date"
            required
            type="date"
            value={from}
            max={to || undefined}
            onChange={setDate("from")}
          />
        </label>
        <label>
          To
          <input
            aria-label="Report end date"
            required
            type="date"
            value={to}
            min={from || undefined}
            onChange={setDate("to")}
          />
        </label>
        <button className="primary-button" type="submit" disabled={loading}>
          <TrendingUp size={16} />
          {loading ? "Loading…" : "Apply dates"}
        </button>
        <button
          className="secondary-button export-button"
          type="button"
          onClick={exportCsv}
          disabled={!report?.orderRows?.length}
        >
          <Download size={15} /> Export CSV
        </button>
      </form>
      <FormError message={rangeError} className="report-range-error" />
      {error && <ErrorBanner onRetry={reload}>{error}</ErrorBanner>}
      {loading && !report ? (
        <LoadingState label="Loading sales report…" />
      ) : (
        report && (
          <>
            <ReportSummary summary={report.summary} />
            <div className="report-panels">
              <DailySalesChart days={report.daily} />
              <TopProducts products={report.topProducts} />
            </div>
            <AnalysisSection analysis={report.analysis} from={report.from} to={report.to} />
            <OrderDetailsTable rows={report.orderRows} from={report.from} to={report.to} />
          </>
        )
      )}
    </section>
  );
}
