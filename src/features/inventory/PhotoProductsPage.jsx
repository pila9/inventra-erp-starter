import { useRef, useState } from "react";
import { Check, ImagePlus, Sparkles, X } from "lucide-react";
import { productsApi } from "../../api/index.js";
import { FormError, Footnote } from "../../components/Feedback.jsx";
import { PageHeading } from "../../components/Page.jsx";
import { shopSections } from "../../constants/labels.js";
import { fillBlanks, parseSizes } from "./photoProducts.js";
import { productWarnings } from "./productWarnings.js";
import { resizePhoto } from "./resizePhoto.js";

const emptyFields = { name: "", shopCategory: "", color: "", description: "", price: "" };

/** Staff upload product photos with a price, the AI suggests the details, and staff check and add them. */
export function PhotoProductsPage({ inventory, defaultThreshold }) {
  const [cards, setCards] = useState([]);
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");
  const nextId = useRef(1);
  // Photos are read one at a time, so a big upload does not hit the AI all at once.
  const queue = useRef(Promise.resolve());

  const change = (id, changes) =>
    setCards((current) => current.map((card) => (card.id === id ? { ...card, ...changes(card), id: card.id } : card)));
  const remove = (id) => setCards((current) => current.filter((card) => card.id !== id));

  function read(id, photo) {
    change(id, () => ({ busy: "reading", error: "" }));
    queue.current = queue.current.then(async () => {
      try {
        const draft = await productsApi.aiDraft(photo);
        change(id, (card) => ({ busy: "", fields: fillBlanks(card.fields, draft) }));
      } catch (readError) {
        change(id, () => ({ busy: "", error: readError.message }));
      }
    });
  }

  async function choose(event) {
    const files = [...event.target.files];
    event.target.value = "";
    setError("");
    for (const file of files) {
      try {
        const photo = await resizePhoto(file);
        const id = nextId.current++;
        setCards((current) => [
          ...current,
          { id, photo, fields: { ...emptyFields, price }, sizes: "", busy: "", error: "", saved: 0 },
        ]);
        read(id, photo);
      } catch (photoError) {
        setError(`${file.name}: ${photoError.message}`);
      }
    }
  }

  async function add(event, card) {
    event.preventDefault();
    const rows = parseSizes(card.sizes);
    if (!rows) {
      change(card.id, () => ({ error: "Write sizes like S 3, M 5, or only a number for one size." }));
      return;
    }
    change(card.id, () => ({ busy: "saving", error: "" }));
    const { name, shopCategory, color, description, price: unitPrice } = card.fields;
    const code = `P-${Date.now().toString(36).toUpperCase()}-${card.id}`;
    let saved = card.saved;
    try {
      // After a failure, pressing the button again carries on with the sizes not yet added.
      for (const [index, row] of rows.entries()) {
        if (index < saved) continue;
        const input = {
          name,
          shopCategory,
          color,
          description,
          sku: rows.length > 1 ? `${code}-${index + 1}` : code,
          category: "Finished Good",
          unitPrice: Number(unitPrice),
          size: row.size,
          stock: row.stock,
          incoming: 0,
          lowStockThreshold: defaultThreshold,
        };
        // One photo is enough: the other sizes of this color show it too.
        await inventory.addProduct(input, index === 0 ? card.photo : "");
        saved = index + 1;
      }
      remove(card.id);
    } catch (saveError) {
      change(card.id, () => ({ busy: "", saved, error: saveError.message }));
    }
  }

  return (
    <section className="content">
      <PageHeading
        title="Add by photo"
        description="Upload product photos with a price. The AI suggests the details, and you check them before adding."
      />

      <div className="table-card modal-form photo-upload">
        <label>
          Price ($) for the next photos (optional)
          <input type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} />
        </label>
        <label>
          Product photos
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={choose} />
        </label>
        <FormError message={error} />
      </div>

      {!cards.length && (
        <div className="empty-state">
          <ImagePlus size={27} />
          <b>No photos waiting</b>
          <p>Choose one or more photos to start. Nothing is added until you press Add to shop.</p>
        </div>
      )}

      <div className="photo-cards">
        {cards.map((card) => {
          const bind = (field) => ({
            value: card.fields[field],
            onChange: (event) => {
              const { value } = event.target;
              change(card.id, (current) => ({ fields: { ...current.fields, [field]: value } }));
            },
          });
          const rows = parseSizes(card.sizes);
          const form = { ...card.fields, category: "Finished Good", size: rows?.[0]?.size ?? "" };
          const warnings = card.busy || card.saved ? [] : productWarnings(form, inventory.items, true);
          return (
            <form key={card.id} className="table-card modal-form" onSubmit={(event) => add(event, card)}>
              <img src={card.photo} alt={card.fields.name || "New product"} />
              {card.busy === "reading" && (
                <p className="form-hint" role="status">
                  <span className="spinner" /> Reading the photo…
                </p>
              )}
              <label>
                Product name
                <input required maxLength="120" {...bind("name")} />
              </label>
              <div className="form-grid">
                <label>
                  Price ($)
                  <input required type="number" min="0" step="0.01" {...bind("price")} />
                </label>
                <label>
                  Shop section
                  <select required {...bind("shopCategory")}>
                    <option value="" disabled>
                      Choose…
                    </option>
                    {shopSections.map((section) => (
                      <option key={section}>{section}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="form-grid">
                <label>
                  Color
                  <input maxLength="30" {...bind("color")} />
                </label>
                <label>
                  Sizes and stock
                  <input
                    placeholder="S 3, M 5 or just 10"
                    value={card.sizes}
                    onChange={(event) => {
                      const { value } = event.target;
                      change(card.id, () => ({ sizes: value, error: "" }));
                    }}
                  />
                </label>
              </div>
              <label>
                Description
                <textarea maxLength="2000" rows="3" {...bind("description")} />
              </label>
              {warnings.length > 0 && (
                <div className="form-warnings" role="status">
                  <b>Please check (you can still add it)</b>
                  <ul>
                    {warnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}
              <FormError message={card.error} />
              <div className="modal-actions">
                <button className="secondary-button" type="button" onClick={() => remove(card.id)}>
                  <X size={15} /> Remove
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  disabled={Boolean(card.busy)}
                  onClick={() => read(card.id, card.photo)}
                >
                  <Sparkles size={15} /> Read again
                </button>
                <button className="primary-button" type="submit" disabled={Boolean(card.busy)}>
                  <Check size={15} /> {card.busy === "saving" ? "Adding…" : "Add to shop"}
                </button>
              </div>
            </form>
          );
        })}
      </div>
      <Footnote>Photos are sent to the AI company to be read. The AI can be wrong, so check every box.</Footnote>
    </section>
  );
}
