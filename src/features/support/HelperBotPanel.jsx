import { useState } from "react";
import { Bot, Pencil, Plus, Power, Trash2 } from "lucide-react";
import { CardHeader } from "../../components/Page.jsx";
import { BotAnswerModal } from "./BotAnswerModal.jsx";

/** What the helper bot is doing, and the answers it knows. */
export function HelperBotPanel({ helperBot }) {
  const { data: bot, loading, error } = helperBot;
  // null = closed, { answer: null } = adding, { answer } = editing
  const [editor, setEditor] = useState(null);
  if (loading || error) return null;

  const name = bot.username ? `@${bot.username}` : "Your bot";
  const status = !bot.configured
    ? "Not set up yet. The bot token has not been added to the website (see the Developer guide, Telegram helper bot)."
    : bot.problem
      ? `Telegram does not accept the saved token. ${bot.problem} Copy it again from @BotFather (/mybots, your bot, API Token), save it in Vercel and redeploy.`
      : !bot.connected
        ? `${name} is ready. Press Connect so customers' messages reach it.`
        : `Connected. Customers who message ${name} get answers, and you are asked when it cannot answer.${
            bot.ai ? ` The AI helper is on (${bot.ai}).` : " The AI helper is off."
          }`;

  return (
    <section className="production-card support-card helper-bot">
      <CardHeader
        title="Telegram helper bot"
        description="Answers simple questions, then passes the rest to you on Telegram."
      >
        {bot.configured && !bot.connected && (
          <button className="primary-button" type="button" onClick={helperBot.connect}>
            <Bot size={16} /> Connect
          </button>
        )}
        {bot.configured && (
          <button className="secondary-button" type="button" onClick={helperBot.addStarter}>
            Add starter answers
          </button>
        )}
        {bot.configured && (
          <button className="secondary-button" type="button" onClick={() => setEditor({ answer: null })}>
            <Plus size={16} /> New answer
          </button>
        )}
      </CardHeader>
      <p className={`bot-status ${bot.connected ? "on" : ""}`}>{status}</p>
      {bot.configured && bot.answers.length === 0 && (
        <p className="support-no-replies">
          No answers yet. Press Add starter answers for ready-made ones (delivery, payment, refunds, promo codes and
          more), then change them to suit your shop. Without answers, the bot passes every message to you.
        </p>
      )}
      {bot.answers.length > 0 && (
        <ul className="bot-answers">
          {bot.answers.map((answer) => (
            <li key={answer.id} className={answer.active ? "" : "off"}>
              <div>
                <b>{answer.keywords}</b>
                {answer.alertOwner && <span className="bot-tag">Tells you too</span>}
                <p>{answer.answer}</p>
              </div>
              <div className="production-actions">
                <button
                  className="user-action-button"
                  type="button"
                  onClick={() => helperBot.updateAnswer(answer.id, { ...answer, active: !answer.active })}
                >
                  <Power size={14} /> {answer.active ? "Switch off" : "Switch on"}
                </button>
                <button className="user-action-button" type="button" onClick={() => setEditor({ answer })}>
                  <Pencil size={14} /> Edit
                </button>
                <button
                  className="user-action-button"
                  type="button"
                  aria-label="Delete answer"
                  onClick={() => helperBot.removeAnswer(answer)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editor && (
        <BotAnswerModal
          answer={editor.answer}
          onSubmit={(input) =>
            editor.answer ? helperBot.updateAnswer(editor.answer.id, input) : helperBot.addAnswer(input)
          }
          onClose={() => setEditor(null)}
        />
      )}
    </section>
  );
}
