import { useEffect, useRef, useState } from "react";
import { activityApi } from "../../api/index.js";
import { useResource } from "../../hooks/useResource.js";

const noFilters = { user: "", action: "", area: "", from: "", to: "" };

/** The activity log list with its filters and page. Reloads whenever a filter or the page changes. */
export function useActivity({ active }) {
  const [filters, setFilters] = useState(noFilters);
  const [page, setPageNumber] = useState(1);
  const state = useRef({ filters, page });
  state.current = { filters, page };
  const log = useResource(() => activityApi.list({ ...state.current.filters, page: state.current.page }));
  const { load } = log;

  useEffect(() => {
    if (active) load();
  }, [active, filters, page, load]);

  return {
    ...log,
    filters,
    page,
    setFilter: (name, value) => {
      setFilters((current) => ({ ...current, [name]: value }));
      setPageNumber(1);
    },
    setPage: (next) => setPageNumber(Math.max(1, next)),
  };
}
