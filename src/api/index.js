// Every endpoint the UI calls, in one place. Change a URL or method here only.
import { api } from "./client.js";

const post = (path, body) => api(path, { method: "POST", body });
const patch = (path, body) => api(path, { method: "PATCH", body });
const remove = (path) => api(path, { method: "DELETE" });

export const authApi = {
  status: () => api("/auth/status"),
  me: () => api("/auth/me"),
  setup: (input) => post("/auth/setup", input),
  login: (input) => post("/auth/login", input),
  logout: () => post("/auth/logout"),
  changePassword: (input) => post("/auth/password", input),
};

export const productsApi = {
  list: () => api("/products"),
  create: (input) => post("/products", input),
  photoFromLink: (url) => post("/products/photo-from-link", { url }),
  importRows: (rows) => post("/products/import", { rows }),
  aiDraft: (data) => post("/products/ai-draft", { data }),
  update: (id, input) => patch(`/products/${id}`, input),
  receive: (id, quantity) => post(`/products/${id}/receipts`, { quantity }),
  recordSale: (id, quantity) => post(`/products/${id}/sales`, { quantity }),
  remove: (id) => remove(`/products/${id}`),
  setImage: (id, data) => api(`/products/${id}/image`, { method: "PUT", body: { data } }),
};

export const slidesApi = {
  list: () => api("/products/slides"),
  create: (input) => post("/products/slides", input),
  update: (id, input) => patch(`/products/slides/${id}`, input),
  remove: (id) => remove(`/products/slides/${id}`),
};

export const banksApi = {
  get: () => api("/settings/banks"),
  save: (accounts) => api("/settings/banks", { method: "PUT", body: { accounts } }),
};

export const khqrApi = {
  get: () => api("/settings/khqr"),
  save: (input) => api("/settings/khqr", { method: "PUT", body: input }),
  remove: () => remove("/settings/khqr"),
};

export const productionApi = {
  list: () => api("/production/orders"),
  create: (input) => post("/production/orders", input),
  complete: (id) => post(`/production/orders/${id}/complete`),
  cancel: (id) => post(`/production/orders/${id}/cancel`),
};

export const ordersApi = {
  list: () => api("/orders"),
  create: (input) => post("/orders", input),
  process: (id) => post(`/orders/${id}/process`),
  fulfill: (id) => post(`/orders/${id}/fulfill`),
  cancel: (id) => post(`/orders/${id}/cancel`),
  pay: (id) => post(`/orders/${id}/pay`),
  unpay: (id) => post(`/orders/${id}/unpay`),
  paymentIssue: (id, message) => post(`/orders/${id}/payment-issue`, { message }),
  refund: (id, input) => post(`/orders/${id}/refund`, input),
  paywayCheck: (id) => post(`/orders/${id}/payway-check`),
  declineRefund: (id, message) => post(`/orders/${id}/refund-decline`, { message }),
  removeRefund: (id) => api(`/orders/${id}/refund`, { method: "DELETE" }),
};

export const promosApi = {
  list: () => api("/promos"),
  create: (input) => post("/promos", input),
  update: (id, input) => patch(`/promos/${id}`, input),
  remove: (id) => remove(`/promos/${id}`),
};

export const customersApi = {
  list: () => api("/orders/customers"),
  create: (input) => post("/orders/customers", input),
  update: (id, input) => patch(`/orders/customers/${id}`, input),
  remove: (id) => remove(`/orders/customers/${id}`),
};

export const reportsApi = {
  sales: (from, to) => api(`/reports/sales?${new URLSearchParams({ from, to })}`),
};

export const usersApi = {
  list: () => api("/users"),
  create: (input) => post("/users", input),
  update: (id, input) => patch(`/users/${id}`, input),
  remove: (id) => remove(`/users/${id}`),
};

export const supportApi = {
  list: () => api("/support/tickets"),
  create: (input) => post("/support/tickets", input),
  setStatus: (id, status) => patch(`/support/tickets/${id}`, { status }),
  reply: (id, message) => post(`/support/tickets/${id}/replies`, { message }),
};

export const helperBotApi = {
  get: () => api("/support/bot"),
  connect: () => post("/support/bot/connect"),
  addStarter: () => post("/support/bot/starter"),
  createAnswer: (input) => post("/support/bot/answers", input),
  updateAnswer: (id, input) => patch(`/support/bot/answers/${id}`, input),
  removeAnswer: (id) => remove(`/support/bot/answers/${id}`),
};

export const settingsApi = {
  get: () => api("/settings"),
  update: (input) => patch("/settings", input),
};

export const activityApi = {
  list: (filters) => {
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "" && value != null));
    return api(`/activity?${query}`);
  },
};
