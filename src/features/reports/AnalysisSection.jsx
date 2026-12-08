import { Download } from "lucide-react";
import { CardHeader } from "../../components/Page.jsx";
import { downloadCsv } from "../../utils/csv.js";
import { formatMoney } from "../../utils/format.js";
import { analysisTables } from "./analysisTables.js";

const formats = {
  money: formatMoney,
  percent: (value) => `${value}%`,
  change: (value) => (value === null ? "—" : `${value > 0 ? "+" : ""}${value}%`),
  days: (value) => (value === null ? "—" : value),
};

/** One analysis as a table, with its own CSV export for use in a spreadsheet or notebook. */
function AnalysisTable({ table, rows, filename }) {
  const { title, description, columns, empty } = table;
  const csvColumns = columns.map(([label, key]) => [label, key]);

  return (
    <section className="production-card analysis-card">
      <CardHeader title={title} description={description}>
        <button
          className="secondary-button"
          type="button"
          aria-label={`Export ${title} CSV`}
          onClick={() => downloadCsv(filename, csvColumns, rows)}
          disabled={!rows.length}
        >
          <Download size={15} /> CSV
        </button>
      </CardHeader>
      {rows.length ? (
        <div className="production-table-wrap">
          <table className="production-table analysis-table">
            <thead>
              <tr>
                {columns.map(([label]) => (
                  <th key={label}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index}>
                  {columns.map(([label, key, format]) => (
                    <td key={label}>{formats[format] ? formats[format](row[key]) : row[key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="analysis-empty">{empty}</p>
      )}
    </section>
  );
}

export function AnalysisSection({ analysis, from, to }) {
  return (
    <div className="analysis-grid">
      {analysisTables(analysis).map((table) => (
        <AnalysisTable key={table.id} table={table} rows={table.rows} filename={`${table.id}-${from}-to-${to}.csv`} />
      ))}
    </div>
  );
}
