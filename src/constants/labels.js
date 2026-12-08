// Display text for the status codes returned by the API.
export const productionStatusLabels = { PLANNED: "Planned", COMPLETED: "Completed", CANCELLED: "Cancelled" };
export const orderStatusLabels = {
  OPEN: "Open",
  PROCESSING: "Processing",
  FULFILLED: "Fulfilled",
  CANCELLED: "Cancelled",
};
export const roleLabels = { ADMIN: "Admin", MANAGER: "Manager", STAFF: "Staff" };
export const userStatusLabels = { ACTIVE: "Active", INVITED: "Invited", DISABLED: "Disabled" };
export const supportStatusLabels = { OPEN: "Open", IN_PROGRESS: "In progress", RESOLVED: "Resolved" };
export const supportPriorityLabels = { LOW: "Low", NORMAL: "Normal", HIGH: "High", URGENT: "Urgent" };
export const supportCategoryLabels = {
  GENERAL: "General",
  ACCOUNT: "Account",
  INVENTORY: "Inventory",
  PRODUCTION: "Production",
  ORDERS: "Orders",
  TECHNICAL: "Technical",
};

/** Keep in sync with `shopSections` on the server. */
export const shopSections = ["Dresses", "Clothing", "Shoes", "Skincare", "Accessories"];

export const productCategories = ["Finished Good", "Raw Material", "Work in Progress"];

/** Keep in sync with `slideLabels` on the server. */
export const slideLabels = ["Promotion", "Discount", "New arrival", "Coming soon"];
