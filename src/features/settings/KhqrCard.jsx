import { useRef, useState } from "react";
import { FormError } from "../../components/Feedback.jsx";
import { CardHeader } from "../../components/Page.jsx";
import { khqrApi } from "../../api/index.js";
import { useMountEffect } from "../../hooks/useMountEffect.js";
import { useResource } from "../../hooks/useResource.js";
import { useSubmit } from "../../hooks/useSubmit.js";
import { resizePhoto } from "../inventory/resizePhoto.js";

/** Upload the KHQR code that online shop customers scan to pay. */
export function KhqrCard() {
  const saved = useResource(khqrApi.get);
  const { load, setData } = saved;
  const [name, setName] = useState(null);
  const [picture, setPicture] = useState("");
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const { saving, error, setError, run } = useSubmit();
  const fileInput = useRef(null);
  useMountEffect(() => {
    load();
  });

  const khqr = saved.data?.khqr;
  const shownName = name ?? khqr?.name ?? "";
  const preview = picture || khqr?.image;
  const canChange = Boolean(saved.data?.canChange);

  function reset(data) {
    setData(data);
    setName(null);
    setPicture("");
    setConfirmingRemove(false);
    fileInput.current.value = "";
  }

  async function choose(event) {
    const file = event.target.files[0];
    if (!file) return;
    try {
      setError("");
      setPicture(await resizePhoto(file));
    } catch (chooseError) {
      setError(chooseError.message);
    }
  }

  const submit = (event) =>
    run(event, async () => {
      if (!preview) throw new Error("Choose your KHQR picture.");
      reset(await khqrApi.save({ name: shownName, image: preview }));
    });

  /** The first click asks, the second removes. */
  async function remove() {
    if (!confirmingRemove) return setConfirmingRemove(true);
    try {
      reset(await khqrApi.remove());
    } catch (removeError) {
      setError(removeError.message);
    }
  }

  return (
    <form className="production-card settings-card khqr-card" onSubmit={submit}>
      <CardHeader
        title="KHQR payment"
        description="Customers of the online shop can scan this code to pay. Check your bank app before sending an order."
      />
      <div className="settings-form">
        <label>
          Account name (as your bank shows it)
          <input
            required
            disabled={!canChange}
            maxLength="80"
            value={shownName}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          KHQR picture
          <input
            ref={fileInput}
            disabled={!canChange}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={choose}
          />
        </label>
        {preview && <img className="khqr-preview" src={preview} alt="KHQR code preview" />}
        {saved.data && !canChange && <p className="form-hint">Only an admin can change this code.</p>}
        {saved.data?.demo && (
          <p className="form-hint">
            Demo logins are on, so any visitor can replace this code. The shop tells customers not to send real money.
          </p>
        )}
      </div>
      <FormError message={error || saved.error} className="settings-error" />
      <div className="settings-actions">
        {khqr && (
          <button className="secondary-button" type="button" onClick={remove} disabled={!canChange}>
            {confirmingRemove ? "Click again to remove" : "Remove QR"}
          </button>
        )}
        <button className="primary-button" type="submit" disabled={saving || !canChange}>
          {saving ? "Saving…" : "Save KHQR"}
        </button>
      </div>
    </form>
  );
}
