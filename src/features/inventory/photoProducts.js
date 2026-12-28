// The rules behind the "Add by photo" screen.

/**
 * Reads the "Sizes and stock" box: "10" is ten of one size, "S 3, M 5" is two sizes with their stock.
 * A size without a number has no stock yet. Returns null when it cannot be understood.
 */
export function parseSizes(text) {
  const parts = text
    .split(/[,;\n]/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (!parts.length) return [{ size: "", stock: 0 }];
  if (parts.length === 1 && /^\d+$/.test(parts[0])) return [{ size: "", stock: Number(parts[0]) }];

  const rows = parts.map((part) => {
    const match = /^(.*?)\s*(?:[:=]|\s+x\s+|\s)\s*(\d+)$/i.exec(part);
    return match ? { size: match[1].trim(), stock: Number(match[2]) } : { size: part, stock: 0 };
  });
  const names = rows.map((row) => row.size.toLowerCase());
  const bad = rows.some((row) => !row.size || row.size.length > 20 || /[-:=]$|\s-\d+$/.test(row.size));
  return bad || new Set(names).size !== names.length ? null : rows;
}

/** What the AI found, put only into the boxes staff have not filled in. */
export function fillBlanks(fields, draft) {
  const found = { ...draft, price: draft.price == null ? "" : String(draft.price) };
  return Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, value || found[name] || ""]));
}
