import { StatusBadge } from "../../components/Controls.jsx";
import { orderStatusLabels, supportStatusLabels } from "../../constants/labels.js";
import { formatDate, formatMoney, plural, salesOrderNumber } from "../../utils/format.js";
import { PriorityBadge } from "../support/PriorityBadge.jsx";
import { DashboardCard, DashboardEmpty } from "./DashboardCard.jsx";

export function RecentOrders({ orders, onOpen }) {
  return (
    <DashboardCard
      className="dashboard-list-card"
      title="Recent orders"
      description="Latest customer orders and fulfillment status."
      linkLabel="All orders"
      onLink={onOpen}
    >
      {orders.length ? (
        <div className="dashboard-list">
          {orders.map((order) => (
            <button className="dashboard-list-row" type="button" key={order.id} onClick={onOpen}>
              <span className="dashboard-list-main">
                <b>
                  {salesOrderNumber(order.id)} · {order.customer}
                </b>
                <small>
                  {formatDate(order.createdAt)} · {plural(order.items.length, "item")}
                </small>
              </span>
              <StatusBadge status={order.status} labels={orderStatusLabels} />
              <strong>{formatMoney(order.totalAmount)}</strong>
            </button>
          ))}
        </div>
      ) : (
        <DashboardEmpty title="No orders yet" message="New customer orders will appear here." />
      )}
    </DashboardCard>
  );
}

export function RecentTickets({ tickets, onOpen }) {
  return (
    <DashboardCard
      className="dashboard-list-card"
      title="Support inbox"
      description="Latest customer support requests."
      linkLabel="Support"
      onLink={onOpen}
    >
      {tickets.length ? (
        <div className="dashboard-list">
          {tickets.map((ticket) => (
            <button className="dashboard-list-row dashboard-ticket-row" type="button" key={ticket.id} onClick={onOpen}>
              <span className="dashboard-list-main">
                <b>{ticket.subject}</b>
                <small>
                  {ticket.requester} · {formatDate(ticket.updatedAt)}
                </small>
              </span>
              <StatusBadge status={ticket.status} labels={supportStatusLabels} />
              <PriorityBadge priority={ticket.priority} />
            </button>
          ))}
        </div>
      ) : (
        <DashboardEmpty title="No support tickets" message="New requests will appear here." />
      )}
    </DashboardCard>
  );
}
