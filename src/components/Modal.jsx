import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { classNames } from "./classNames.js";

/** Dialog with a title bar. Closes on Escape, the X button or a click on the backdrop. */
export function Modal({ titleId, title, subtitle, className, onClose, children }) {
  const dialog = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const previous = document.activeElement;
    // Start in the first field, unless something inside already took focus (autoFocus).
    if (!dialog.current.contains(document.activeElement)) {
      dialog.current.querySelector("input, select, textarea, .modal-actions button")?.focus();
    }
    const onKeyDown = (event) => {
      if (event.key === "Escape") close.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus?.();
    };
  }, []);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialog}
        className={classNames("modal", className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-header">
          <div>
            <h2 id={titleId}>{title}</h2>
            <p>{subtitle}</p>
          </div>
          <button className="icon-button" type="button" aria-label="Close dialog" onClick={onClose}>
            <X size={19} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function ModalActions({ onCancel, saving, cancelLabel = "Cancel", children }) {
  return (
    <div className="modal-actions">
      <button className="secondary-button" type="button" onClick={onCancel}>
        {cancelLabel}
      </button>
      <button className="primary-button" type="submit" disabled={saving}>
        {children}
      </button>
    </div>
  );
}
