import { helperBotApi } from "../../api/index.js";
import { useResource } from "../../hooks/useResource.js";

const empty = { configured: false, connected: false, username: "", answers: [] };

/** The Telegram helper bot: whether it is connected, and the answers it knows. */
export function useHelperBot({ notify, confirm }) {
  const bot = useResource(helperBotApi.get, { initial: empty, initialLoading: true });
  const { setData } = bot;

  const addAnswer = async (input) => {
    const answer = await helperBotApi.createAnswer(input);
    setData((current) => ({ ...current, answers: [...current.answers, answer] }));
    notify("Bot answer added");
  };

  const updateAnswer = async (id, input) => {
    const answer = await helperBotApi.updateAnswer(id, input);
    setData((current) => ({ ...current, answers: current.answers.map((item) => (item.id === id ? answer : item)) }));
    notify("Bot answer saved");
  };

  async function removeAnswer(answer) {
    const accepted = await confirm({
      title: "Delete this answer?",
      message: "The bot will stop answering these words. Customers it cannot answer are sent to you.",
      confirmLabel: "Delete answer",
    });
    if (!accepted) return;
    try {
      await helperBotApi.removeAnswer(answer.id);
      setData((current) => ({ ...current, answers: current.answers.filter((item) => item.id !== answer.id) }));
      notify("Bot answer deleted");
    } catch (error) {
      notify(error.message);
    }
  }

  async function addStarter() {
    try {
      const { added, answers } = await helperBotApi.addStarter();
      setData((current) => ({ ...current, answers }));
      notify(added ? `${added} starter answers added` : "You already have all the starter answers");
    } catch (error) {
      notify(error.message);
    }
  }

  async function connect() {
    try {
      const status = await helperBotApi.connect();
      setData((current) => ({ ...current, ...status }));
      notify("Helper bot connected");
    } catch (error) {
      notify(error.message);
    }
  }

  return { ...bot, addAnswer, updateAnswer, removeAnswer, addStarter, connect };
}
