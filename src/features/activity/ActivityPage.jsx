import { ChevronLeft, ChevronRight, ScrollText } from "lucide-react";
import { SelectFilter } from "../../components/Controls.jsx";
import { DataState, Footnote } from "../../components/Feedback.jsx";
import { PageHeading } from "../../components/Page.jsx";
import { formatDateTime } from "../../utils/format.js";

const actionLabels = {
  SIGN_IN: "Signed in",
  SIGN_IN_FAILED: "Failed sign-in",
  SIGN_OUT: "Signed out",
  ADD: "Added",
  EDIT: "Edited",
  DELETE: "Deleted",
  ACTION: "Did",
};

/** Admin-only list of who signed in and what they added, edited or deleted. */
export function ActivityPage({ activity }) {
  const { data, loading, error, filters, setFilter, page, setPage, load } = activity;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <section className="content">
      <PageHeading
        title="Activity log"
        badge={data ? `(${data.total} records)` : undefined}
        description="See who signed in and who added, edited or deleted data. Only administrators can see this."
      />
      <div className="toolbar">
        <SelectFilter label="Filter by person" value={filters.user} onChange={(value) => setFilter("user", value)}>
          <option value="">Everyone</option>
          {(data?.users ?? []).map((person) => (
            <option key={person.email} value={person.email}>
              {person.name ? `${person.name} (${person.email})` : person.email}
            </option>
          ))}
        </SelectFilter>
        <SelectFilter label="Filter by action" value={filters.action} onChange={(value) => setFilter("action", value)}>
          <option value="">All actions</option>
          {Object.entries(actionLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectFilter>
        <SelectFilter label="Filter by area" value={filters.area} onChange={(value) => setFilter("area", value)}>
          <option value="">All areas</option>
          {(data?.areas ?? []).map((area) => (
            <option key={area}>{area}</option>
          ))}
        </SelectFilter>
        <label className="date-filter">
          From
          <input type="date" value={filters.from} onChange={(event) => setFilter("from", event.target.value)} />
        </label>
        <label className="date-filter">
          To
          <input type="date" value={filters.to} onChange={(event) => setFilter("to", event.target.value)} />
        </label>
        <button className="secondary-button" type="button" onClick={() => load()}>
          Refresh
        </button>
      </div>
      <div className="table-card">
        <div className="table-scroll">
          <DataState
            loading={loading && !data}
            loadingLabel="Loading activity…"
            error={error}
            errorTitle="Could not load the activity log"
            onRetry={() => load()}
            isEmpty={data && data.items.length === 0}
            empty={{
              icon: ScrollText,
              title: "Nothing here yet",
              message: "Activity appears as people use the admin.",
            }}
          >
            <table className="stack-table activity-table">
              <thead>
                <tr>
                  <th>WHEN</th>
                  <th>WHO</th>
                  <th>WHAT</th>
                  <th>AREA</th>
                  <th>FROM</th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((item) => (
                  <tr key={item.id}>
                    <td data-label="When">{formatDateTime(item.createdAt)}</td>
                    <td data-label="Who">
                      <b>{item.userName || "Unknown"}</b>
                      <small className="order-date">{item.userEmail}</small>
                    </td>
                    <td data-label="What">
                      <span className={`activity-tag ${item.action.toLowerCase()}`}>
                        {actionLabels[item.action] ?? item.action}
                      </span>
                      <span className="activity-summary">{item.summary}</span>
                    </td>
                    <td data-label="Area">{item.area}</td>
                    <td data-label="From">
                      <code>{item.ip || "—"}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataState>
        </div>
        <footer className="table-footer">
          <span className="result-count">{data ? `Page ${page} of ${pages}` : ""}</span>
          <div className="pagination">
            <button className="secondary-button" type="button" onClick={() => setPage(page - 1)} disabled={page <= 1}>
              <ChevronLeft size={15} /> Newer
            </button>
            <button className="next-button" type="button" onClick={() => setPage(page + 1)} disabled={page >= pages}>
              Older <ChevronRight size={15} />
            </button>
          </div>
        </footer>
      </div>
      <Footnote>Records cannot be edited or deleted from the app.</Footnote>
    </section>
  );
}
