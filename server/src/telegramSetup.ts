import "dotenv/config";
import { config } from "./config.js";
import { notifyOwner } from "./lib/telegram.js";

// `npm run telegram:setup`: shows your chat ID, then sends a test message once it is in .env.
// Never prints the bot token.
async function main() {
  if (!config.telegramBotToken) return console.log("Add TELEGRAM_BOT_TOKEN to the .env file first.");
  if (config.telegram) {
    const sent = await notifyOwner("✅ Test: your shop can send you payment alerts.");
    return console.log(sent ? "Sent. Check Telegram." : "Not sent. Check the token and chat ID.");
  }
  const response = await fetch(`https://api.telegram.org/bot${config.telegramBotToken}/getUpdates`);
  const data = (await response.json()) as {
    ok: boolean;
    result?: { message?: { chat: { id: number; title?: string; first_name?: string } } }[];
  };
  if (!data.ok) return console.log("Telegram refused the token. Copy it again from @BotFather.");
  const chats = new Map(data.result?.flatMap(({ message }) => (message ? [[message.chat.id, message.chat]] : [])));
  if (!chats.size) return console.log("No messages yet. Send 'hello' to your bot in Telegram, then run this again.");
  for (const chat of chats.values()) console.log(`TELEGRAM_CHAT_ID=${chat.id}   (${chat.title ?? chat.first_name})`);
}

main().catch(() => console.log("Telegram is not answering. Check your internet and try again."));
