import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";

/** Add or change one thing the bot can answer. */
export function BotAnswerModal({ answer, onSubmit, onClose }) {
  const { form, bind, setField } = useForm(answer ?? { keywords: "", answer: "", active: true, alertOwner: false });
  const { saving, error, run } = useSubmit();

  const submit = (event) =>
    run(event, async () => {
      await onSubmit({
        keywords: form.keywords,
        answer: form.answer,
        active: form.active,
        alertOwner: form.alertOwner,
      });
      onClose();
    });

  return (
    <Modal
      titleId="bot-answer-title"
      title={answer ? "Change bot answer" : "New bot answer"}
      subtitle="When a customer writes any of these words, the bot sends your answer."
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={submit}>
        <label>
          Words customers write
          <input required maxLength="400" placeholder="delivery, ship, how long" {...bind("keywords")} />
          <small>Separate words with commas. Capital letters do not matter.</small>
        </label>
        <label>
          Answer the bot sends
          <textarea
            required
            maxLength="1500"
            rows="4"
            placeholder="We deliver in Phnom Penh in 1 to 2 days."
            {...bind("answer")}
          />
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={form.alertOwner}
            onChange={(event) => setField("alertOwner", event.target.checked)}
          />
          <span>
            Also tell me on Telegram
            <small>Use this for problems, like refunds. The bot sends the answer, then you finish the job.</small>
          </span>
        </label>
        <FormError message={error} />
        <ModalActions onCancel={onClose} saving={saving}>
          {saving ? "Saving…" : "Save answer"}
        </ModalActions>
      </form>
    </Modal>
  );
}
