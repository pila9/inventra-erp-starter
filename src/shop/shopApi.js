import { api } from "../api/client.js";

const post = (path, body) => api(path, { method: "POST", body });

export const shopApi = {
  catalog: () => api("/shop"),
  order: (input) => post("/shop/orders", input),
  checkPromo: (input) => post("/shop/promo/check", input),
  account: () => api("/shop/account"),
  register: (input) => post("/shop/account/register", input),
  login: (input) => post("/shop/account/login", input),
  logout: () => post("/shop/account/logout"),
  myOrders: () => api("/shop/account/orders"),
  paywayQr: (id) => post(`/shop/account/orders/${id}/payway`),
  paywayCheck: (id) => post(`/shop/account/orders/${id}/payway/check`),
  paymentSent: (id, paymentRef) => post(`/shop/account/orders/${id}/payment-sent`, { paymentRef }),
  requestRefund: (id, message) => post(`/shop/account/orders/${id}/refund-request`, { message }),
  updateProfile: (input) => api("/shop/account", { method: "PATCH", body: input }),
  changePassword: (input) => post("/shop/account/password", input),
  message: (input) => post("/shop/messages", input),
  chat: (input) => post("/shop/chat", input),
};
