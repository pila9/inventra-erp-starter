import { useEffect, useState } from "react";
import { Check, ClipboardList, Download, Plus, ShoppingCart, Users } from "lucide-react";
import { Options, SearchField, SelectFilter } from "../../components/Controls.jsx";
import { DataState, Footnote } from "../../components/Feedback.jsx";
import { CardHeader, PageHeading, StatCard } from "../../components/Page.jsx";
import { orderStatusLabels } from "../../constants/labels.js";
import { downloadCsv } from "../../utils/csv.js";
import { localDateString } from "../../utils/date.js";
import { formatMoney, matchesQuery, salesOrderNumber } from "../../utils/format.js";
import { CustomersModal } from "./CustomersModal.jsx";
import { DeclineRefundModal } from "./DeclineRefundModal.jsx";
import { InvoiceModal } from "./InvoiceModal.jsx";
import { orderCsvColumns, orderCsvRows } from "./orderCsv.js";
import { PaymentProblemModal } from "./PaymentProblemModal.jsx";
import { awaitsRefundAnswer, paymentLabels, paymentState } from "./paymentState.js";
import { RefundModal } from "./RefundModal.jsx";
import { SalesOrderModal } from "./SalesOrderModal.jsx";
import { SalesOrderTable } from "./SalesOrderTable.jsx";
import { useCustomers } from "./useCustomers.js";

export function OrdersPage({ products, salesOrders, business }) {
  const { data: orders, loading, error } = salesOrders;
  const [creating, setCreating] = useState(false);
  const [managingCustomers, setManagingCustomers] = useState(false);
  const customers = useCustomers();
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [problemOrder, setProblemOrder] = useState(null);
  const [refundOrder, setRefundOrder] = useState(null);
  const [declineOrder, setDeclineOrder] = useState(null);
  // A link from a Telegram alert (?order=SO-00054) starts the list searched down to that order.
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get("order") ?? "");
  // Then forgotten, so coming back to this page shows every order again.
  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname + window.location.hash);
  }, []);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const saleProducts = products.filter((product) => product.category === "Finished Good");
  const filtered = orders.filter(
    (order) =>
      matchesQuery(query, order.customer, order.email || "", salesOrderNumber(order.id)) &&
      (statusFilter === "ALL" ||
        order.status === statusFilter ||
        paymentState(order) === statusFilter ||
        (statusFilter === "REQUESTED" && awaitsRefundAnswer(order))),
  );
  const exportCsv = () =>
    downloadCsv(`orders-${localDateString(new Date())}.csv`, orderCsvColumns, orderCsvRows(filtered));
  const pendingCount = orders.filter((order) => order.status === "OPEN" || order.status === "PROCESSING").length;
  const fulfilledRevenue = orders
    .filter((order) => order.status === "FULFILLED")
    .reduce((total, order) => total + order.totalAmount, 0);

  return (
    <section className="content">
      <PageHeading
        className="order-heading"
        title="Orders"
        badge="Sales management"
        description="Create customer orders, track fulfillment, and review sales totals."
      />
      <div className="production-summary order-summary">
        <StatCard icon={ShoppingCart} label="Total orders" value={orders.length} />
        <StatCard icon={ClipboardList} tone="planned-icon" label="Open / processing" value={pendingCount} />
        <StatCard icon={Check} tone="completed-icon" label="Fulfilled revenue" value={formatMoney(fulfilledRevenue)} />
      </div>
      <div className="production-card">
        <CardHeader title="Customer orders" description="Stock is deducted when an order is fulfilled.">
          <button
            className="primary-button"
            type="button"
            onClick={() => setCreating(true)}
            disabled={!saleProducts.length}
          >
            <Plus size={17} /> Create order
          </button>
        </CardHeader>
        {!saleProducts.length && (
          <div className="production-hint">
            Add at least one Finished Good in Inventory before creating a sales order.
          </div>
        )}
        <div className="order-toolbar">
          <SearchField
            label="Search orders"
            placeholder="Search customer or order number"
            value={query}
            onChange={setQuery}
          />
          <SelectFilter label="Filter orders by status" value={statusFilter} onChange={setStatusFilter}>
            <option value="ALL">All statuses</option>
            <Options labels={orderStatusLabels} />
            <option value="CHECK">{paymentLabels.CHECK}</option>
            <option value="PROBLEM">{paymentLabels.PROBLEM}</option>
            <option value="REQUESTED">Refund requested</option>
            <option value="REFUNDED">{paymentLabels.REFUNDED}</option>
          </SelectFilter>
          <button className="secondary-button" type="button" onClick={exportCsv} disabled={!filtered.length}>
            <Download size={15} /> Export CSV
          </button>
          <button className="secondary-button" type="button" onClick={() => setManagingCustomers(true)}>
            <Users size={15} /> Customers
          </button>
        </div>
        <DataState
          loading={loading}
          loadingLabel="Loading customer orders…"
          error={error}
          errorTitle="Could not load orders"
          isEmpty={filtered.length === 0}
          empty={{
            icon: ShoppingCart,
            title: orders.length ? "No matching orders" : "No customer orders yet",
            message: orders.length
              ? "Try another search or status filter."
              : "Create an order to start tracking customer sales.",
          }}
        >
          <SalesOrderTable
            orders={filtered}
            onProcess={salesOrders.process}
            onFulfill={salesOrders.fulfill}
            onCancel={salesOrders.cancel}
            onInvoice={setInvoiceOrder}
            onSetPaid={salesOrders.setPaid}
            onProblem={setProblemOrder}
            onRefund={setRefundOrder}
            onDecline={setDeclineOrder}
            onCheckPayway={salesOrders.checkPayway}
          />
        </DataState>
      </div>
      <Footnote>Orders do not reserve stock until fulfillment. Inventory is checked again when fulfilled.</Footnote>

      {creating && (
        <SalesOrderModal
          products={saleProducts}
          customers={customers.data}
          onSubmit={salesOrders.create}
          onClose={() => setCreating(false)}
        />
      )}
      {managingCustomers && <CustomersModal customers={customers} onClose={() => setManagingCustomers(false)} />}
      {problemOrder && (
        <PaymentProblemModal
          order={problemOrder}
          onSave={salesOrders.setPaymentIssue}
          onClose={() => setProblemOrder(null)}
        />
      )}
      {refundOrder && (
        <RefundModal
          order={refundOrder}
          onSave={salesOrders.refund}
          onRemove={salesOrders.removeRefund}
          onClose={() => setRefundOrder(null)}
        />
      )}
      {declineOrder && (
        <DeclineRefundModal
          order={declineOrder}
          onSave={salesOrders.declineRefund}
          onClose={() => setDeclineOrder(null)}
        />
      )}
      {invoiceOrder && <InvoiceModal order={invoiceOrder} business={business} onClose={() => setInvoiceOrder(null)} />}
    </section>
  );
}
