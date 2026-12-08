import { useRef, useState } from "react";
import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { shopSections, slideLabels } from "../../constants/labels.js";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";
import { resizePhoto } from "./resizePhoto.js";
import { useSlides } from "./useSlides.js";

const blank = { label: slideLabels[0], title: "", text: "", section: "", active: true };
/** Slides are shown wider than product photos. */
const slideWidth = 1400;

const fields = ({ label, title, text, section, active }) => ({ label, title, text, section, active });

/** Add, edit, hide and remove the pictures that slide across the shop's home page. */
export function SlidesModal({ onClose }) {
  const slides = useSlides();
  const { form, setForm, bind } = useForm(blank);
  const [editing, setEditing] = useState(null);
  const [picture, setPicture] = useState("");
  const [removingId, setRemovingId] = useState(null);
  const { saving, error, setError, run } = useSubmit();
  const fileInput = useRef(null);

  function reset() {
    setEditing(null);
    setRemovingId(null);
    setForm(blank);
    setPicture("");
    setError("");
    fileInput.current.value = "";
  }

  async function choose(event) {
    const file = event.target.files[0];
    if (!file) return;
    try {
      setError("");
      setPicture(await resizePhoto(file, slideWidth));
    } catch (chooseError) {
      setError(chooseError.message);
    }
  }

  const submit = (event) =>
    run(event, async () => {
      await slides.save(editing?.id, { ...form, ...(picture ? { image: picture } : {}) });
      reset();
    });

  function edit(slide) {
    reset();
    setEditing(slide);
    setForm(fields(slide));
  }

  async function change(task) {
    try {
      setError("");
      await task();
    } catch (changeError) {
      setError(changeError.message);
    }
  }

  /** The first click asks, the second removes. */
  function remove(id) {
    if (removingId !== id) return setRemovingId(id);
    change(async () => {
      await slides.remove(id);
      reset();
    });
  }

  const preview = picture || editing?.imageUrl;

  return (
    <Modal
      titleId="slides-modal-title"
      title="Shop slides"
      subtitle="Pictures that slide across the top of the shop, for promotions and new products."
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={submit}>
        <div className="form-grid">
          <label>
            Type
            <select {...bind("label")}>
              {slideLabels.map((label) => (
                <option key={label}>{label}</option>
              ))}
            </select>
          </label>
          <label>
            Opens
            <select {...bind("section")}>
              <option value="">All products</option>
              {shopSections.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Title
          <input required maxLength="80" placeholder="20% off all dresses" {...bind("title")} />
        </label>
        <label>
          Short text (optional)
          <input maxLength="160" placeholder="This week only" {...bind("text")} />
        </label>
        <label>
          Picture (wide pictures look best)
          <input
            ref={fileInput}
            type="file"
            required={!editing}
            accept="image/jpeg,image/png,image/webp"
            onChange={choose}
          />
        </label>
        {preview && <img className="slide-preview" src={preview} alt="Slide preview" />}
        <small>A slide only announces an offer. To charge a lower price, change it on the product.</small>
        <FormError message={error || slides.error} />
        <ModalActions
          onCancel={editing ? reset : onClose}
          saving={saving}
          cancelLabel={editing ? "Cancel edit" : "Close"}
        >
          {editing ? "Save changes" : "Add slide"}
        </ModalActions>
        <ul className="slide-list">
          {slides.data.map((slide) => (
            <li key={slide.id}>
              <img src={slide.imageUrl} alt="" />
              <span>
                <b>{slide.title}</b>
                <small>
                  {slide.label} · {slide.active ? "Showing in shop" : "Hidden"}
                </small>
              </span>
              <button
                className="user-action-button"
                type="button"
                aria-label={`${slide.active ? "Hide" : "Show"} ${slide.title}`}
                title={slide.active ? "Hide from shop" : "Show in shop"}
                onClick={() => change(() => slides.save(slide.id, { ...fields(slide), active: !slide.active }))}
              >
                {slide.active ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
              <button
                className="user-action-button"
                type="button"
                aria-label={`Edit ${slide.title}`}
                onClick={() => edit(slide)}
              >
                <Pencil size={14} />
              </button>
              <button
                className="user-action-button"
                type="button"
                aria-label={`Remove ${slide.title}`}
                onClick={() => remove(slide.id)}
              >
                {removingId === slide.id ? "Confirm" : <Trash2 size={14} />}
              </button>
            </li>
          ))}
          {!slides.data.length && <li>No slides yet.</li>}
        </ul>
      </form>
    </Modal>
  );
}
