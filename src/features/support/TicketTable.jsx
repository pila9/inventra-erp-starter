import { StatusBadge } from "../../components/Controls.jsx";
import { supportCategoryLabels, supportStatusLabels } from "../../constants/labels.js";
import { formatDate, supportTicketNumber } from "../../utils/format.js";
import { mainContact } from "./contactLinks.js";
import { PriorityBadge } from "./PriorityBadge.jsx";

export function TicketTable({ tickets, onView }) {
  return (
    <div className="production-table-wrap">
      <table className="stack-table production-table support-table">
        <thead>
          <tr>
            <th>TICKET</th>
            <th>REQUESTER</th>
            <th>CATEGORY</th>
            <th>PRIORITY</th>
            <th>STATUS</th>
            <th>UPDATED</th>
            <th>ACTION</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <tr key={ticket.id}>
              <td>
                <div className="support-subject">
                  <code>{supportTicketNumber(ticket.id)}</code>
                  <b>{ticket.subject}</b>
                </div>
              </td>
              <td data-label="Requester">
                <div className="support-requester">
                  <b>{ticket.requester}</b>
                  <small>{mainContact(ticket)}</small>
                </div>
              </td>
              <td data-label="Category">{supportCategoryLabels[ticket.category] || ticket.category}</td>
              <td data-label="Priority">
                <PriorityBadge priority={ticket.priority} />
              </td>
              <td data-label="Status">
                <StatusBadge status={ticket.status} labels={supportStatusLabels} />
              </td>
              <td data-label="Updated">
                <span className="support-date">{formatDate(ticket.updatedAt)}</span>
              </td>
              <td data-label="Action">
                <button className="user-action-button" type="button" onClick={() => onView(ticket)}>
                  View ticket
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
