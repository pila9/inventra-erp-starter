import { useRef, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { productsApi } from "../../api/index.js";
import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { useSubmit } from "../../hooks/useSubmit.js";
import { resizePhoto } from "./resizePhoto.js";
import { downloadExampleFile } from "./exampleFile.js";
import { readTable, tableToProducts } from "./importProducts.js";

/** Staff choose an Excel or CSV file; the products in it are added or updated. */
export function ImportModal({ onClose, onDone }) {
  const [parsed, setParsed] = useState(null);
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState(null);
  const { saving, error, setError, run } = useSubmit();
  const fileInput = useRef(null);

  async function choose(event) {
    const file = event.target.files[0];
    if (!file) return;
    setError("");
    setResult(null);
    try {
      const next = tableToProducts(await readTable(file));
      if (!next.hasRequiredColumns) {
        setParsed(null);
        setError(
          "The first row needs these headings: Name, SKU, Category and Unit price. Download the example file to see.",
        );
        return;
      }
      if (!next.rows.length) {
        setParsed(null);
        setError("That file has no products under the headings.");
        return;
      }
      setFileName(file.name);
      setParsed(next);
    } catch (problem) {
      setParsed(null);
      setError(problem.message || "Could not read that file.");
    }
  }

  const [progress, setProgress] = useState("");

  /** Downloads each photo link on the server, shrinks it here and saves it on its product. Returns the failures. */
  async function addPhotos(sent) {
    const wanted = sent.filter(({ row, skipped }) => row.photoLink && !skipped);
    if (!wanted.length) return [];
    const bySku = new Map((await productsApi.list()).map((product) => [product.sku.toLowerCase(), product.id]));
    const failures = [];
    let done = 0;
    async function one({ row, sheetRow }) {
      try {
        const { data } = await productsApi.photoFromLink(row.photoLink);
        const photo = await resizePhoto(await (await fetch(data)).blob());
        await productsApi.setImage(bySku.get(String(row.sku).toLowerCase()), photo);
      } catch (problem) {
        failures.push({ row: sheetRow, message: `Photo not added. ${problem.message}` });
      }
      done += 1;
      setProgress(`Adding photos… ${done} of ${wanted.length}`);
    }
    // A few at a time, so a long list is quick but does not overload the website.
    const queue = [...wanted];
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        while (queue.length) await one(queue.shift());
      }),
    );
    return failures;
  }

  const upload = (event) =>
    run(event, async () => {
      const summary = await productsApi.importRows(parsed.rows);
      // The server counts rows from 1 in the order sent; show the spreadsheet's own row numbers.
      const skipped = new Set(summary.errors.map((e) => e.row));
      const problems = summary.errors.map((e) => ({ ...e, row: parsed.sheetRows[e.row - 1] }));
      const sent = parsed.rows.map((row, index) => ({
        row,
        sheetRow: parsed.sheetRows[index],
        skipped: skipped.has(index + 1),
      }));
      setParsed(null);
      const photoProblems = await addPhotos(sent).catch((problem) => [{ row: "-", message: problem.message }]);
      setProgress("");
      setResult({ ...summary, errors: [...problems, ...photoProblems].sort((a, b) => a.row - b.row) });
      await onDone();
    });

  return (
    <Modal
      titleId="import-title"
      title="Add products from Excel"
      subtitle="Upload a file instead of typing each product."
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={upload}>
        <p className="import-hint">
          Choose an Excel (.xlsx) or CSV file. The example file shows which columns must be filled (pink) and which can
          be empty (grey). New SKUs are added; SKUs you already have are updated. To add photos too, fill the optional
          Photo link column; if a link does not work, only that photo is skipped.
        </p>
        <button
          className="secondary-button"
          type="button"
          onClick={() => downloadExampleFile().catch(() => setError("Could not make the example file."))}
        >
          <Download size={15} /> Download example Excel file
        </button>
        <label className="file-pick">
          <FileSpreadsheet size={18} />
          <span>{fileName || "Choose Excel or CSV file"}</span>
          <input ref={fileInput} type="file" accept=".xlsx,.csv" onChange={choose} />
        </label>

        {parsed && (
          <div className="import-preview">
            <b>{parsed.rows.length} products found.</b>
            {parsed.unknownHeadings.length > 0 && (
              <small>Not used (heading not recognised): {parsed.unknownHeadings.join(", ")}</small>
            )}
            <ul>
              {parsed.rows.slice(0, 5).map((row, index) => (
                <li key={index}>
                  {row.name} · {row.sku} · {row.category} · ${row.unitPrice}
                </li>
              ))}
              {parsed.rows.length > 5 && <li>…and {parsed.rows.length - 5} more</li>}
            </ul>
          </div>
        )}

        {result && (
          <div className="import-preview">
            <b>
              Done: {result.created} added, {result.updated} updated
              {result.errors.length ? `, ${result.errors.length} problem(s)` : ""}.
            </b>
            {result.errors.length > 0 && (
              <ul>
                {result.errors.map((item) => (
                  <li key={item.row}>
                    Row {item.row}: {item.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <FormError message={error} />
        {result ? (
          <div className="modal-actions">
            <button className="primary-button" type="button" onClick={onClose}>
              Close
            </button>
          </div>
        ) : (
          <ModalActions onCancel={onClose} saving={saving || !parsed}>
            {saving ? progress || "Adding…" : parsed ? `Add ${parsed.rows.length} products` : "Add products"}
          </ModalActions>
        )}
      </form>
    </Modal>
  );
}
