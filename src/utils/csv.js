const escapeCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;

/** @param columns array of `[header, rowKey]` pairs */
export function toCsv(columns, rows) {
  return [
    columns.map(([label]) => escapeCell(label)).join(","),
    ...rows.map((row) => columns.map(([, key]) => escapeCell(row[key])).join(",")),
  ].join("\r\n");
}

export function downloadCsv(filename, columns, rows) {
  // The byte-order mark makes spreadsheet apps read the file as UTF-8.
  const url = URL.createObjectURL(new Blob(["﻿", toCsv(columns, rows)], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
