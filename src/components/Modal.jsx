import { X } from "lucide-react";
import { classNames } from "./classNames.js";

/** Dialog with a title bar. Closes on the X button or a click on the backdrop. */
export function Modal({ titleId, title, subtitle, className, onClose, children }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className={classNames("modal", className)} role="dialog" aria-modal="true" aria-labelledby={titleId}>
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

export function ModalActions({ onCancel, saving, children }) {
  return (
    <div className="modal-actions">
      <button className="secondary-button" type="button" onClick={onCancel}>
        Cancel
      </button>
      <button className="primary-button" type="submit" disabled={saving}>
        {children}
      </button>
    </div>
  );
}
