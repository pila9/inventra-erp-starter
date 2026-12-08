import { api } from "../api/client.js";

const post = (path, body) => api(path, { method: "POST", body });

export const shopApi = {
  catalog: () => api("/shop"),
  order: (input) => post("/shop/orders", input),
  account: () => api("/shop/account"),
  register: (input) => post("/shop/account/register", input),
  login: (input) => post("/shop/account/login", input),
  logout: () => post("/shop/account/logout"),
  myOrders: () => api("/shop/account/orders"),
  updateProfile: (input) => api("/shop/account", { method: "PATCH", body: input }),
  changePassword: (input) => post("/shop/account/password", input),
  message: (input) => post("/shop/messages", input),
};
