/** Turns a spreadsheet (Excel .xlsx or .csv) into product rows for the import. */

/** Column names staff may use. Capitals, spaces and symbols do not matter. */
const columnNames = {
  name: ["name", "productname", "product", "item", "title"],
  sku: ["sku", "code", "productcode", "itemcode", "barcode"],
  category: ["category", "type", "group"],
  stock: ["stock", "quantity", "qty", "instock", "onhand"],
  incoming: ["incoming", "onorder", "ordered"],
  unitPrice: ["unitprice", "price", "sellingprice", "saleprice"],
  lowStockThreshold: ["lowstockalertat", "lowstock", "lowstockthreshold", "alertat", "reorderlevel"],
  shopCategory: ["shopsection", "shopcategory", "section", "shop"],
  size: ["size"],
  color: ["color", "colour"],
  description: ["description", "details", "notes"],
  photoLink: ["photolink", "photourl", "photo", "imagelink", "imageurl", "image", "picture", "picturelink"],
};
const numberFields = ["stock", "incoming", "unitPrice", "lowStockThreshold"];

const simplify = (text) =>
  String(text ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** Reads CSV text, including quoted cells with commas, quotes and line breaks. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const input = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === "," || char === ";") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** Reads a chosen file into a table of cells (array of rows). */
export async function readTable(file) {
  if (/\.csv$/i.test(file.name)) return parseCsv(await file.text());
  if (/\.xlsx$/i.test(file.name)) {
    // Loaded only when staff upload an Excel file, so the rest of the app stays small.
    const { readSheet } = await import("read-excel-file/browser");
    return readSheet(file);
  }
  throw new Error("Choose an Excel (.xlsx) or CSV file. Old .xls files: open them in Excel and Save As .xlsx.");
}

/**
 * Matches the first row's headings to product fields.
 * Returns `{ rows, unknownHeadings }`; each row is a product object ready for the API.
 */
export function tableToProducts(table) {
  const [heading = [], ...body] = table;
  const fieldAt = heading.map((title) => {
    const key = simplify(title);
    return Object.keys(columnNames).find((field) => columnNames[field].includes(key)) ?? null;
  });
  const unknownHeadings = heading.filter((title, index) => !fieldAt[index] && String(title ?? "").trim());
  const rows = [];
  const sheetRows = [];
  body.forEach((cells, index) => {
    if (cells.every((cell) => cell === null || cell === undefined || String(cell).trim() === "")) return;
    const product = {};
    fieldAt.forEach((field, column) => {
      const cell = cells[column];
      if (!field || cell === null || cell === undefined || String(cell).trim() === "") return;
      const text = String(cell).trim();
      if (numberFields.includes(field)) {
        const number = Number(text.replace(/[$,\s]/g, ""));
        product[field] = Number.isNaN(number) ? text : number;
      } else product[field] = text;
    });
    // Shop section is matched without caring about capitals ("dresses" → "Dresses").
    if (typeof product.shopCategory === "string") {
      const wanted = simplify(product.shopCategory);
      const section = ["Dresses", "Clothing", "Shoes", "Skincare", "Accessories"].find((s) => simplify(s) === wanted);
      if (section) product.shopCategory = section;
    }
    rows.push(product);
    sheetRows.push(index + 2);
  });
  return {
    rows,
    sheetRows,
    unknownHeadings,
    hasRequiredColumns: ["name", "sku", "category", "unitPrice"].every((f) => fieldAt.includes(f)),
    fieldAt,
  };
}
