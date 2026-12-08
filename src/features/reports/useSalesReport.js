import { reportsApi } from "../../api/index.js";
import { useResource } from "../../hooks/useResource.js";

export function useSalesReport() {
  return useResource(reportsApi.sales, { resetOnLoad: true });
}
