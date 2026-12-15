import { useState } from "react";
import { Check, Clock, MessageSquare, Plus } from "lucide-react";
import { Options, SearchField, SelectFilter } from "../../components/Controls.jsx";
import { DataState, FormError } from "../../components/Feedback.jsx";
import { CardHeader, PageHeading, StatCard } from "../../components/Page.jsx";
import { supportStatusLabels } from "../../constants/labels.js";
import { matchesQuery, supportTicketNumber } from "../../utils/format.js";
import { HelperBotPanel } from "./HelperBotPanel.jsx";
import { NewTicketModal } from "./NewTicketModal.jsx";
import { TicketDetailModal } from "./TicketDetailModal.jsx";
import { TicketTable } from "./TicketTable.jsx";

export function SupportPage({ support, helperBot }) {
  const { data: tickets, loading, error } = support;
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState(null);
  const [actionError, setActionError] = useState("");
  const resolvedCount = tickets.filter((ticket) => ticket.status === "RESOLVED").length;
  const filtered = tickets.filter(
    (ticket) =>
      matchesQuery(
        query,
        ticket.subject,
        ticket.requester,
        ticket.email,
        ticket.phone,
        ticket.telegram,
        supportTicketNumber(ticket.id),
      ) &&
      (statusFilter === "ALL" || ticket.status === statusFilter),
  );

  function view(ticket) {
    setSelected(ticket);
    setActionError("");
  }

  /** Runs an action on the open ticket and shows the result in the dialog. Returns success. */
  async function updateSelected(action) {
    setActionError("");
    try {
      const updated = await action();
      setSelected((current) => (current?.id === updated.id ? updated : current));
      return true;
    } catch (failure) {
      setActionError(failure.message);
      return false;
    }
  }

  return (
    <section className="content">
      <PageHeading
        className="support-heading"
        title="Support"
        badge="Help desk"
        description="Track support requests, keep customers updated, and resolve issues."
      />
      <div className="production-summary support-summary">
        <StatCard icon={MessageSquare} label="Total tickets" value={tickets.length} />
        <StatCard icon={Clock} tone="planned-icon" label="Open / in progress" value={tickets.length - resolvedCount} />
        <StatCard icon={Check} tone="completed-icon" label="Resolved" value={resolvedCount} />
      </div>
      <HelperBotPanel helperBot={helperBot} />
      <section className="production-card support-card">
        <CardHeader title="Support tickets" description="Review requests and reply to customers.">
          <button className="primary-button" type="button" onClick={() => setCreating(true)}>
            <Plus size={16} /> New ticket
          </button>
        </CardHeader>
        <div className="support-toolbar">
          <SearchField
            label="Search support tickets"
            placeholder="Search subject, requester, or ticket ID"
            value={query}
            onChange={setQuery}
          />
          <SelectFilter label="Filter tickets by status" value={statusFilter} onChange={setStatusFilter}>
            <option value="ALL">All statuses</option>
            <Options labels={supportStatusLabels} />
          </SelectFilter>
        </div>
        {!loading && !error && <FormError message={actionError} className="support-action-error" />}
        <DataState
          loading={loading}
          loadingLabel="Loading support tickets…"
          error={error}
          errorTitle="Could not load support tickets"
          onRetry={support.load}
          isEmpty={filtered.length === 0}
          empty={{
            icon: MessageSquare,
            title: tickets.length ? "No matching tickets" : "No support tickets yet",
            message: tickets.length
              ? "Try another search or status filter."
              : "Create a ticket to start tracking a customer request.",
          }}
        >
          <TicketTable tickets={filtered} onView={view} />
        </DataState>
      </section>

      {creating && <NewTicketModal onSubmit={support.create} onClose={() => setCreating(false)} />}
      {selected && (
        <TicketDetailModal
          key={selected.id}
          ticket={selected}
          error={actionError}
          onChangeStatus={(status) => updateSelected(() => support.setStatus(selected.id, status))}
          onReply={(message) => updateSelected(() => support.reply(selected.id, message))}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}
