import { useState } from "react";
import { Send } from "lucide-react";
import { Options } from "../../components/Controls.jsx";
import { FormError } from "../../components/Feedback.jsx";
import { Modal } from "../../components/Modal.jsx";
import { supportCategoryLabels, supportStatusLabels } from "../../constants/labels.js";
import { formatDateTime, supportTicketNumber } from "../../utils/format.js";
import { contactOptions } from "./contactLinks.js";
import { PriorityBadge } from "./PriorityBadge.jsx";

export function TicketDetailModal({ ticket, error, onChangeStatus, onReply, onClose }) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSending(true);
    if (await onReply(message)) setMessage("");
    setSending(false);
  }

  return (
    <Modal
      titleId="support-detail-title"
      title={`${supportTicketNumber(ticket.id)} · ${ticket.subject}`}
      subtitle={`Submitted by ${ticket.requester}`}
      className="support-modal support-detail-modal"
      onClose={onClose}
    >
      <div className="support-detail-body">
        <div className="support-detail-meta">
          <PriorityBadge priority={ticket.priority} suffix=" priority" />
          <label>
            Status
            <select
              aria-label="Ticket status"
              value={ticket.status}
              onChange={(event) => onChangeStatus(event.target.value)}
            >
              <Options labels={supportStatusLabels} />
            </select>
          </label>
        </div>
        <div className="support-reach-links">
          <b>Answer {ticket.requester} on:</b>
          {contactOptions(ticket).map((option) =>
            option.href ? (
              <a
                key={option.key}
                className={`reach-link ${option.key}`}
                href={option.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {option.label}: {option.text}
              </a>
            ) : (
              <span key={option.key} className="reach-link">
                {option.label}: {option.text}
              </span>
            ),
          )}
        </div>
        <div className="support-description">
          <small>
            {supportCategoryLabels[ticket.category] || ticket.category} · {formatDateTime(ticket.createdAt)}
          </small>
          <p>{ticket.description}</p>
        </div>
        <div className="support-replies">
          <h3>Notes</h3>
          {ticket.replies.length ? (
            ticket.replies.map((reply) => (
              <article className="support-reply" key={reply.id}>
                <div>
                  <b>{reply.author}</b>
                  <small>{formatDateTime(reply.createdAt)}</small>
                </div>
                <p>{reply.message}</p>
              </article>
            ))
          ) : (
            <p className="support-no-replies">
              No replies yet. Answer the customer on Telegram, by phone or by email, then write a short note here.
            </p>
          )}
        </div>
        <form className="support-reply-form" onSubmit={submit}>
          <label htmlFor="support-reply">Note for the team (the customer does not see this)</label>
          <textarea
            id="support-reply"
            required
            maxLength="2000"
            rows="3"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="What did you tell them?"
          />
          <FormError message={error} />
          <button className="primary-button" type="submit" disabled={sending}>
            {sending ? (
              "Sending…"
            ) : (
              <>
                <Send size={15} /> Save note
              </>
            )}
          </button>
        </form>
      </div>
    </Modal>
  );
}
