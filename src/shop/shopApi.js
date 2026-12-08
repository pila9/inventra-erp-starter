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
  message: (input) => post("/shop/messages", input),
};
