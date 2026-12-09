/** The example Excel file staff download: filled-in products on sheet 1, plain instructions on sheet 2. */

const required = { fontWeight: "bold", textColor: "#ffffff", backgroundColor: "#b0446b", align: "center" };
const optional = { fontWeight: "bold", textColor: "#333333", backgroundColor: "#e3e6ec", align: "center" };

/** [heading, must it be filled?, what to write, example] */
const columns = [
  ["Name", true, "The product name, as customers see it.", "Floral summer dress"],
  ["SKU", true, "A short code that is different for every product. Same SKU again = update that product.", "DRS-001"],
  ["Category", true, "Your own group for the product (used in the admin).", "Dresses"],
  ["Unit price", true, "Selling price. Numbers only, no words.", "24.50"],
  [
    "Stock",
    false,
    "How many you have now. Empty = 0 for a new product; empty = keep the current stock for an old one.",
    "12",
  ],
  ["Low-stock alert at", false, "Warn me when stock goes down to this number. Empty = 5.", "3"],
  [
    "Shop section",
    false,
    "Put it in the online shop under: Dresses, Clothing, Shoes, Skincare or Accessories. Empty = not shown in the shop.",
    "Dresses",
  ],
  ["Size", false, "Empty is fine.", "M"],
  ["Color", false, "Empty is fine.", "Pink"],
  ["Description", false, "A few words for the shop page. Empty is fine.", "Light dress for hot days."],
  [
    "Photo link",
    false,
    "Web address of the picture (JPG, PNG or WebP). Must open the picture itself: right-click the picture, Copy image address. Empty = no photo.",
    "https://example.com/dress.jpg",
  ],
];

const examples = [
  ["Floral summer dress", "DRS-001", "Dresses", 24.5, 12, 3, "Dresses", "M", "Pink", "Light dress for hot days.", ""],
  ["White sneakers", "SHO-001", "Shoes", 32, 8, 2, "Shoes", "38", "White", "", ""],
  ["Face cream 50ml", "SKN-001", "Skincare", 9.9, 30, 5, "Skincare", "", "", "Soft cream for every day.", ""],
];

export function exampleSheets() {
  const heading = columns.map(([name, must]) => ({ value: name, ...(must ? required : optional) }));
  const guide = [
    [
      { value: "Column", ...required },
      { value: "Must fill?", ...required },
      { value: "What to write", ...required },
      { value: "Example", ...required },
    ],
    ...columns.map(([name, must, help, example]) => [
      { value: name, fontWeight: "bold" },
      {
        value: must ? "YES - cannot be empty" : "No - can be empty",
        textColor: must ? "#b0001e" : "#2b7a3d",
        fontWeight: "bold",
      },
      { value: help, wrap: true },
      { value: example },
    ]),
    [],
    [{ value: "Tips", fontWeight: "bold" }],
    [{ value: "1. Keep the headings in row 1 of the Products sheet exactly as they are." }],
    [{ value: "2. Pink headings must always be filled. Grey headings can be left empty." }],
    [{ value: "3. Delete the 3 example rows, then type or paste your own products." }],
    [{ value: "4. Save, then in the admin go to Inventory > Import Excel and choose the file." }],
    [{ value: "5. Photo link is optional. Without it, add the photo afterwards, one product at a time." }],
  ];
  return [
    {
      sheet: "Products",
      data: [heading, ...examples],
      columns: [28, 12, 14, 12, 8, 18, 14, 8, 10, 32, 36].map((width) => ({ width })),
      stickyRowsCount: 1,
    },
    { sheet: "How to fill", data: guide, columns: [20, 24, 70, 26].map((width) => ({ width })) },
  ];
}

export async function downloadExampleFile() {
  // Loaded only when someone asks for the example, so the rest of the app stays small.
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  await writeExcelFile(exampleSheets()).toFile("products-example.xlsx");
}
