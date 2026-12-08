import { useCallback, useState } from "react";
import { Modal, ModalActions } from "../components/Modal.jsx";

/**
 * In-app replacement for `window.confirm`.
 * `await confirm({ title, message, confirmLabel })` resolves to true or false.
 * Render `dialog` once, near the top of the app.
 */
export function useConfirm() {
  const [request, setRequest] = useState(null);

  const confirm = useCallback((options) => new Promise((resolve) => setRequest({ ...options, resolve })), []);

  function answer(accepted) {
    request.resolve(accepted);
    setRequest(null);
  }

  const dialog = request && (
    <Modal titleId="confirm-title" title={request.title} subtitle={request.message} onClose={() => answer(false)}>
      <form
        className="modal-form"
        onSubmit={(event) => {
          event.preventDefault();
          answer(true);
        }}
      >
        <ModalActions onCancel={() => answer(false)} cancelLabel="Go back">
          {request.confirmLabel}
        </ModalActions>
      </form>
    </Modal>
  );

  return { confirm, dialog };
}
