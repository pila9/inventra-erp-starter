import { formatMoney } from "../../utils/format.js";

const metrics = {
  revenue: ["Sales revenue", formatMoney],
  orderCount: ["Fulfilled orders", String],
  unitsSold: ["Units sold", String],
  averageOrderValue: ["Average order", formatMoney],
};

/** Describes each analysis table: columns are `[header, rowKey, format]`. */
export const analysisTables = (analysis) => [
  {
    id: "period-comparison",
    title: "Compared with the previous period",
    description: "The same number of days, immediately before.",
    columns: [
      ["Measure", "measure"],
      ["This period", "current"],
      ["Previous", "previous"],
      ["Change", "change", "change"],
    ],
    rows: analysis.comparison.map(({ metric, current, previous, change }) => {
      const [measure, format] = metrics[metric];
      return { measure, current: format(current), previous: format(previous), change };
    }),
  },
  {
    id: "stock-forecast",
    title: "Stock forecast",
    description: "How long finished goods will last, based on fulfilled orders in this period.",
    empty: "Add a finished good to see its forecast.",
    columns: [
      ["Product", "productName"],
      ["In stock", "stock"],
      ["Sold", "sold"],
      ["Days left", "daysLeft", "days"],
      ["Status", "status"],
    ],
    rows: analysis.stock,
  },
  {
    id: "sales-by-customer",
    title: "Sales by customer",
    description: "Who brings in the most revenue.",
    empty: "No fulfilled sales in this period.",
    columns: [
      ["Customer", "customer"],
      ["Orders", "orders"],
      ["Revenue", "revenue", "money"],
      ["Share", "share", "percent"],
    ],
    rows: analysis.customers,
  },
  {
    id: "sales-by-category",
    title: "Sales by category",
    description: "Revenue split by product category.",
    empty: "No fulfilled sales in this period.",
    columns: [
      ["Category", "category"],
      ["Units", "units"],
      ["Revenue", "revenue", "money"],
      ["Share", "share", "percent"],
    ],
    rows: analysis.categories,
  },
  {
    id: "sales-by-weekday",
    title: "Sales by weekday",
    description: "Which days orders are fulfilled (UTC).",
    columns: [
      ["Day", "weekday"],
      ["Orders", "orders"],
      ["Revenue", "revenue", "money"],
    ],
    rows: analysis.weekdays,
  },
];
