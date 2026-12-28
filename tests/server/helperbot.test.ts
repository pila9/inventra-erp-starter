import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import {
  findAnswer,
  hasWord,
  tokenProblem,
  webhookSecret,
} from "../../server/src/modules/helperbot/helperbot.service.js";
import { cleanKeywords } from "../../server/src/modules/helperbot/helperbot.schema.js";

// A throwaway database, set before the app is imported so development data is never touched.
process.env.DATABASE_URL = `file:${join(mkdtempSync(join(tmpdir(), "inventra-bot-test-")), "test.db")}`;
process.env.AUTH_SETUP_SECRET = "test-only-setup-secret-0123456789abcdef";
process.env.TELEGRAM_HELPER_BOT_TOKEN = "helper-test-token";
process.env.TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_CHAT_ID = "";
const OWNER = "9001";
process.env.TELEGRAM_CHAT_ID = OWNER;

let server: Server;
let baseUrl = "";
let cookie = "";
/** Everything the bot tried to send to Telegram. */
let sent: {
  method: string;
  chat_id?: string | number;
  text?: string;
  url?: string;
  reply_markup?: { keyboard?: { text: string }[][] };
}[] = [];
/** What the fake AI was asked, and what it will answer (null = it fails). */
const aiCalls: {
  url: string;
  headers: Record<string, string>;
  body: { systemInstruction: { parts: { text: string }[] }; model?: string };
}[] = [];
let aiReply: string | null = "";
const realFetch = globalThis.fetch;

async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const response = await realFetch(baseUrl + path, {
    method,
    headers: { "content-type": "application/json", cookie, ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  cookie = response.headers.get("set-cookie")?.split(";")[0] ?? cookie;
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

const secret = { "x-telegram-bot-api-secret-token": webhookSecret("helper-test-token") };
const fromCustomer = (chat: number, text: string, extra: object = {}) =>
  call(
    "POST",
    "/telegram/webhook",
    {
      message: {
        message_id: 1,
        text,
        chat: { id: chat, type: "private" },
        from: { id: chat, first_name: "Dara", username: "dara_k" },
        ...extra,
      },
    },
    secret,
  );

before(async () => {
  execFileSync("npx", ["prisma", "db", "push", "--skip-generate"], { stdio: "ignore" });
  // Pretend to be Telegram. Calls to this test's own server pass through.
  globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    const url = String(input);
    if (url.startsWith("https://generativelanguage.googleapis.com/") || url.startsWith("https://ai.example/")) {
      aiCalls.push({
        url,
        headers: (init?.headers ?? {}) as Record<string, string>,
        body: JSON.parse(String(init?.body)),
      });
      if (aiReply === null) return new Response("nope", { status: 500 });
      const body = url.includes("googleapis")
        ? { candidates: [{ content: { parts: [{ text: aiReply }] } }] }
        : { choices: [{ message: { content: aiReply } }] };
      return new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
    }
    if (!url.startsWith("https://api.telegram.org/")) return realFetch(input, init);
    const payload = JSON.parse(String(init?.body ?? "{}"));
    sent.push({ method: url.split("/").pop() ?? "", ...payload });
    return new Response(JSON.stringify({ ok: true, result: { username: "peace_bot", url: "https://x/api" } }), {
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;
  const { app } = await import("../../server/src/app.js");
  server = createServer(app).listen(0);
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  await call("POST", "/auth/setup", {
    setupSecret: process.env.AUTH_SETUP_SECRET,
    fullName: "Test Admin",
    email: "admin@example.com",
    password: "test-only-password",
  });
});

after(async () => {
  globalThis.fetch = realFetch;
  server.close();
  (await import("../../server/src/lib/prisma.js")).prisma.$disconnect();
});

test("keywords are tidied, and the answer with the most matching words wins", () => {
  assert.deepEqual(cleanKeywords(" Delivery,  ship ,HOW long, a, delivery"), ["delivery", "ship", "how long"]);
  const answers = [
    { id: 1, keywords: "delivery, ship", answer: "A" },
    { id: 2, keywords: "delivery, how long, days", answer: "B" },
  ];
  assert.equal(findAnswer("How long is delivery in days?", answers)?.answer, "B");
  assert.equal(findAnswer("do you ship?", answers)?.answer, "A");
  assert.equal(findAnswer("hello", answers), null);
});

test("staff add answers, with clear messages when something is missing", async () => {
  assert.equal((await call("POST", "/support/bot/answers", { keywords: "", answer: "x" })).status, 400);
  assert.equal((await call("POST", "/support/bot/answers", { keywords: "delivery", answer: " " })).status, 400);
  const made = await call("POST", "/support/bot/answers", {
    keywords: "Delivery, ship",
    answer: "We deliver in Phnom Penh in 1 to 2 days.",
  });
  assert.equal(made.status, 201);
  assert.equal(made.body.keywords, "delivery, ship");
  const status = await call("GET", "/support/bot");
  assert.equal(status.body.configured, true);
  assert.equal(status.body.username, "peace_bot");
  assert.equal(status.body.answers.length, 1);
  const edited = await call("PATCH", `/support/bot/answers/${made.body.id}`, {
    keywords: "delivery, ship, how long",
    answer: "1 to 2 days.",
  });
  assert.equal(edited.body.answer, "1 to 2 days.");
});

test("only Telegram, with the right secret, may send messages to the bot", async () => {
  const body = { message: { message_id: 1, text: "hi", chat: { id: 1, type: "private" } } };
  assert.equal((await call("POST", "/telegram/webhook", body)).status, 401);
  assert.equal(
    (await call("POST", "/telegram/webhook", body, { "x-telegram-bot-api-secret-token": "nope" })).status,
    401,
  );
});

test("the bot answers a question it knows, and says hello with the topics", async () => {
  sent = [];
  assert.equal((await fromCustomer(111, "How long is the DELIVERY?")).status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].chat_id, 111);
  assert.equal(sent[0].text, "1 to 2 days.");
  sent = [];
  await fromCustomer(111, "/start");
  assert.match(String(sent[0].text), /You can ask me about: delivery/);
});

test("a question the bot cannot answer goes to the owner, who answers by replying", async () => {
  sent = [];
  await fromCustomer(555, "Do you have the red dress in size M?");
  const toCustomer = sent.find((message) => message.chat_id === 555);
  const toOwner = sent.find((message) => String(message.chat_id) === OWNER);
  assert.match(String(toCustomer?.text), /asked the owner/);
  assert.match(
    String(toOwner?.text),
    /From: Dara \(@dara_k\)\nMessage: Do you have the red dress in size M\?\nChat: 555/,
  );

  const tickets = (await call("GET", "/support/tickets")).body;
  assert.equal(tickets.length, 1);
  assert.equal(tickets[0].telegram, "@dara_k");

  sent = [];
  await call(
    "POST",
    "/telegram/webhook",
    {
      message: {
        message_id: 2,
        text: "Yes, we have M. $25.",
        chat: { id: Number(OWNER), type: "private" },
        from: { id: Number(OWNER), first_name: "Owner" },
        reply_to_message: { text: String(toOwner?.text) },
      },
    },
    secret,
  );
  assert.equal(sent[0].chat_id, "555");
  assert.equal(sent[0].text, "Yes, we have M. $25.");
  assert.equal(sent[1].text, "✅ Sent.");

  sent = [];
  await call(
    "POST",
    "/telegram/webhook",
    {
      message: { message_id: 3, text: "hello?", chat: { id: Number(OWNER), type: "private" }, from: { id: 9001 } },
    },
    secret,
  );
  assert.match(String(sent[0].text), /reply to their message/);
});

test("group chats and photos get no hand-off, and a customer cannot flood the owner", async () => {
  sent = [];
  await fromCustomer(777, "anything", { chat: { id: 777, type: "group" } });
  assert.equal(sent.length, 0);
  await fromCustomer(778, "", { text: undefined });
  assert.match(String(sent[0].text), /text only/);
  assert.ok(!sent.some((message) => String(message.chat_id) === OWNER));

  sent = [];
  for (let i = 0; i < 35; i += 1) await fromCustomer(999, `unknown question ${i}`);
  assert.equal(sent.filter((message) => String(message.chat_id) === OWNER).length, 30);
});

test("Connect needs a public https address", async () => {
  delete process.env.ADMIN_URL;
  delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  assert.equal((await call("POST", "/support/bot/connect", {})).status, 400, "a developer's http address is refused");
  process.env.ADMIN_URL = "https://shop.example/admin";
  sent = [];
  assert.equal((await call("POST", "/support/bot/connect", {})).status, 200);
  const hook = sent.find((message) => message.method === "setWebhook");
  assert.equal(hook?.url, "https://shop.example/api/telegram/webhook");
  delete process.env.ADMIN_URL;
});

test("a short word must be a whole word, so 'hi' is not found in 'this'", () => {
  assert.ok(hasWord("hi there", "hi"));
  assert.ok(!hasWord("this is great", "hi"));
  assert.ok(hasWord("is it shipping today", "ship"));
  assert.ok(!hasWord("the relationship", "ship"));
  assert.ok(hasWord("how long is it", "how long"));
});

test("the starter answers are added once, and each problem also reaches the owner", async () => {
  await (await import("../../server/src/lib/prisma.js")).prisma.botAnswer.deleteMany();
  const first = await call("POST", "/support/bot/starter", {});
  assert.equal(first.status, 201);
  assert.ok(first.body.added >= 10);
  assert.equal((await call("POST", "/support/bot/starter", {})).body.added, 0, "pressing it twice adds nothing");
  await (
    await import("../../server/src/lib/prisma.js")
  ).prisma.appSettings.upsert({
    where: { id: 1 },
    update: { phone: "012 345 678", address: "Street 1, Phnom Penh" },
    create: { id: 1, phone: "012 345 678", address: "Street 1, Phnom Penh" },
  });

  const ask = async (chat: number, text: string) => {
    sent = [];
    await fromCustomer(chat, text);
    return {
      reply: String(sent.find((message) => message.chat_id === chat)?.text),
      toOwner: sent.find((message) => String(message.chat_id) === OWNER)?.text,
    };
  };

  const refund = await ask(2001, "My dress is damaged, I want a refund");
  assert.match(refund.reply, /Ask for a refund/);
  assert.match(String(refund.toOwner), /The bot answered, but this may need you/);
  assert.match(String(refund.toOwner), /Chat: 2001/);

  const delivery = await ask(2002, "How long does shipping take?");
  assert.match(delivery.reply, /call you to arrange delivery/);
  assert.equal(delivery.toOwner, undefined, "a plain question does not bother the owner");

  assert.match((await ask(2003, "promo code not working")).reply, /signed in/);
  assert.match((await ask(2004, "I paid already, order SO-00012")).reply, /transaction number/);
  assert.match((await ask(2005, "forgot my password")).reply, /cannot reset passwords/);
  assert.match((await ask(2006, "hello")).reply, /^Hello!/);
  assert.match((await ask(2007, "where are you")).reply, /012 345 678.*Street 1, Phnom Penh/);

  const unknown = await ask(2008, "Do you sell face masks?");
  assert.match(unknown.reply, /asked the owner/);
  assert.match(String(unknown.toOwner), /could not answer this/);
  const thanks = await ask(2009, "this is great, thank you");
  assert.match(thanks.reply, /You are welcome/);
});

test("tokenProblem explains a wrong token without showing it", () => {
  const real = "123456789:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw";
  assert.equal(tokenProblem(real), "");
  assert.match(tokenProblem(`bot${real}`), /starts with the word bot/);
  assert.match(tokenProblem(`"${real}"`), /quote marks/);
  assert.match(tokenProblem(`${real}\nUse this token`), /space or line break/);
  assert.match(tokenProblem("https://t.me/herbalbeautytea_bot"), /link/);
  assert.match(tokenProblem("abc"), /no colon/);
  assert.ok(!tokenProblem(`bot${real}`).includes(real));
});

test("the owner can try a question with /test without creating a ticket or alerting anyone", async () => {
  const { prisma } = await import("../../server/src/lib/prisma.js");
  await prisma.botAnswer.create({
    data: { keywords: "zzrefund, zzdamaged", answer: "Sorry about that.", alertOwner: true },
  });
  const tickets = await prisma.supportTicket.count();
  sent = [];
  const owner = (text: string) => fromCustomer(Number(OWNER), text);
  await owner("/test I want a zzrefund");
  await owner("/test qqq www");
  await owner("hello");
  const texts = sent.map((item) => item.text ?? "");
  assert.match(texts[0], /A customer would get:\nSorry about that/);
  assert.match(texts[0], /open a ticket/);
  assert.match(texts[1], /No answer matches/);
  assert.match(texts[2], /type \/test/);
  assert.ok(sent.every((item) => String(item.chat_id) === OWNER));
  assert.equal(await prisma.supportTicket.count(), tickets);
});

test("Khmer words find answers, and the start buttons each find their own answer", async () => {
  const { prisma } = await import("../../server/src/lib/prisma.js");
  await prisma.botAnswer.deleteMany();
  assert.ok((await call("POST", "/support/bot/starter", {})).body.added >= 10);
  const answers = await prisma.botAnswer.findMany({ orderBy: { id: "asc" } });
  const pick = (text: string) => findAnswer(text, answers)?.keywords.split(",")[0];
  assert.equal(pick("ទំនិញខូច ខ្ញុំចង់សងលុយវិញ"), "refund");
  assert.equal(pick("តើដឹកជញ្ជូនប៉ុន្មានថ្ងៃ"), "delivery");
  assert.equal(pick("ភ្លេចពាក្យសម្ងាត់"), "forgot password");
  assert.equal(pick("សួស្តី"), "hello");
  assert.equal(pick("អរគុណ"), "thank you");

  sent = [];
  await fromCustomer(4242, "/start");
  const keyboard = sent.find((item) => item.reply_markup)?.reply_markup?.keyboard;
  assert.ok(keyboard && keyboard.length >= 4, "the greeting comes with buttons");
  for (const { text } of keyboard.flat()) {
    const found = findAnswer(text.toLowerCase(), answers);
    assert.equal(
      found?.keywords.split(",")[0].toLowerCase(),
      text.toLowerCase(),
      `button "${text}" finds its own answer`,
    );
  }
});

test("pressing Add starter answers adds Khmer words to answers staff already have, and keeps their changes", async () => {
  const { prisma } = await import("../../server/src/lib/prisma.js");
  await prisma.botAnswer.deleteMany();
  await prisma.botAnswer.create({ data: { keywords: "delivery, ship", answer: "My own delivery answer." } });
  const result = (await call("POST", "/support/bot/starter", {})).body;
  assert.equal(result.updated, 1);
  const mine = await prisma.botAnswer.findFirstOrThrow({ where: { answer: "My own delivery answer." } });
  assert.match(mine.keywords, /ដឹកជញ្ជូន/);
  assert.match(mine.keywords, /^delivery, ship/);
  assert.equal((await call("POST", "/support/bot/starter", {})).body.updated, 0, "pressing it twice changes nothing");
});

test("when no keyword matches, the AI answers from the shop facts and the owner gets a copy to check", async () => {
  const { prisma } = await import("../../server/src/lib/prisma.js");
  await prisma.botAnswer.deleteMany();
  await call("POST", "/support/bot/starter", {});
  process.env.AI_API_KEY = "ai-test-key";
  aiCalls.length = 0;
  aiReply = "Yes, we sell face masks. Please look in the Skincare category.";
  try {
    sent = [];
    await fromCustomer(7001, "Do you sell face masks?");
    const reply = sent.find((m) => m.chat_id === 7001)?.text;
    assert.equal(reply, aiReply);
    assert.match(String(sent.find((m) => String(m.chat_id) === OWNER)?.text), /The AI answered this/);
    assert.equal(aiCalls.length, 1);
    assert.ok(!aiCalls[0].url.includes("ai-test-key"), "the key is never in the address");
    assert.equal(aiCalls[0].headers["x-goog-api-key"], "ai-test-key");
    const rules = aiCalls[0].body.systemInstruction.parts[0].text;
    assert.match(rules, /Never promise a refund/);
    assert.match(
      rules,
      /written in Khmer .* write your WHOLE reply in natural, polite Khmer/,
      "Khmer questions get Khmer replies",
    );
    assert.match(rules, /transaction number/, "the shop's own answers are the facts");

    // A keyword match never needs the AI.
    aiCalls.length = 0;
    await fromCustomer(7002, "How long does shipping take?");
    assert.equal(aiCalls.length, 0);
  } finally {
    delete process.env.AI_API_KEY;
  }
});

test("when the AI hands over, fails, or is off, the customer is told the owner was asked", async () => {
  process.env.AI_API_KEY = "ai-test-key";
  try {
    for (const reply of ["HANDOFF", null]) {
      aiReply = reply;
      sent = [];
      await fromCustomer(7010, "I want a special order of 500 boxes");
      assert.match(String(sent.find((m) => m.chat_id === 7010)?.text), /asked the owner/);
      assert.match(String(sent.find((m) => String(m.chat_id) === OWNER)?.text), /could not answer this/);
    }
  } finally {
    delete process.env.AI_API_KEY;
  }
  aiCalls.length = 0;
  sent = [];
  await fromCustomer(7011, "Another unknown question");
  assert.equal(aiCalls.length, 0, "with no key the AI is never called");
  assert.match(String(sent.find((m) => m.chat_id === 7011)?.text), /asked the owner/);
});

test("the daily limit stops the AI, and the owner is asked instead", async () => {
  const { prisma } = await import("../../server/src/lib/prisma.js");
  await prisma.aiUsage.deleteMany();
  process.env.AI_API_KEY = "ai-test-key";
  process.env.AI_DAILY_LIMIT = "2";
  aiReply = "An AI answer.";
  aiCalls.length = 0;
  try {
    for (const chat of [7020, 7021, 7022]) await fromCustomer(chat, `Question number ${chat} about something odd`);
    assert.equal(aiCalls.length, 2, "only two questions reach the AI today");
    sent = [];
    await fromCustomer(7023, "One more odd question");
    assert.match(String(sent.find((m) => m.chat_id === 7023)?.text), /asked the owner/);
  } finally {
    delete process.env.AI_API_KEY;
    delete process.env.AI_DAILY_LIMIT;
  }
});

test("the AI company is a setting: an OpenAI-style one is called with a bearer key", async () => {
  process.env.AI_API_KEY = "other-key";
  process.env.AI_PROVIDER = "openai";
  process.env.AI_BASE_URL = "https://ai.example/v1/";
  process.env.AI_MODEL = "cheap-model";
  aiReply = "Hello from another company.";
  aiCalls.length = 0;
  try {
    const { askAi } = await import("../../server/src/lib/ai.js");
    assert.equal(await askAi("rules", "question"), aiReply);
    assert.equal(aiCalls[0].url, "https://ai.example/v1/chat/completions");
    assert.equal(aiCalls[0].headers.authorization, "Bearer other-key");
    assert.equal(aiCalls[0].body.model, "cheap-model");
    aiReply = null;
    assert.equal(await askAi("rules", "question"), null, "a failing AI gives null, never an error");
  } finally {
    for (const name of ["AI_API_KEY", "AI_PROVIDER", "AI_BASE_URL", "AI_MODEL"]) delete process.env[name];
  }
});

test("/test shows what the AI would say, without sending anything to customers", async () => {
  process.env.AI_API_KEY = "ai-test-key";
  aiReply = "We have face masks in Skincare.";
  try {
    sent = [];
    await fromCustomer(Number(OWNER), "/test do you sell face masks");
    assert.equal(sent.length, 1);
    assert.match(String(sent[0].text), /the AI tries/);
    assert.match(String(sent[0].text), /face masks in Skincare/);
    assert.equal(String(sent[0].chat_id), OWNER);
  } finally {
    delete process.env.AI_API_KEY;
  }
});

const chat = (message: unknown, history?: unknown) => call("POST", "/shop/chat", { message, history });

test("website chat: a keyword answer comes first, with no AI and no alert", async () => {
  const { prisma } = await import("../../server/src/lib/prisma.js");
  await prisma.botAnswer.deleteMany();
  await call("POST", "/support/bot/starter", {});
  process.env.AI_API_KEY = "ai-test-key";
  process.env.TELEGRAM_BOT_TOKEN = "alert-test-token";
  aiCalls.length = 0;
  sent = [];
  try {
    const delivery = await chat("How long is delivery?");
    assert.equal(delivery.status, 200);
    assert.match(delivery.body.reply, /call you to arrange delivery/);
    assert.equal(delivery.body.handoff, false);

    const problem = await chat("My dress is damaged, I want a refund");
    assert.match(problem.body.reply, /Ask for a refund/);
    assert.equal(problem.body.handoff, false, "no contact form");

    assert.equal(aiCalls.length, 0, "keywords never need the AI");
    assert.equal(sent.length, 1, "only the problem alerts the owner");
    assert.match(String(sent[0].text), /please check this[\s\S]*damaged/);
  } finally {
    delete process.env.AI_API_KEY;
    delete process.env.TELEGRAM_BOT_TOKEN;
  }
});

test("website chat: with no keyword the AI answers with the chat so far, and the owner gets a copy", async () => {
  process.env.AI_API_KEY = "ai-test-key";
  process.env.TELEGRAM_BOT_TOKEN = "alert-test-token";
  aiReply = "Yes, we have face masks in Skincare.";
  aiCalls.length = 0;
  sent = [];
  try {
    const result = await chat("Do you sell face masks?", [
      { from: "customer", text: "hi there" },
      { from: "helper", text: "Hello! How can I help?" },
    ]);
    assert.deepEqual(result.body, { reply: aiReply, handoff: false, products: [] }, "no product is named here");
    const sentToAi = (aiCalls[0].body as unknown as { contents: { parts: { text: string }[] }[] }).contents[0].parts[0]
      .text;
    assert.match(sentToAi, /Earlier in this chat:\nCustomer: hi there\nHelper: Hello! How can I help\?/);
    assert.match(sentToAi, /Do you sell face masks\?$/);
    assert.match(JSON.stringify(aiCalls[0].body), /Answer every question the customer asks/);
    const copy = sent.find((message) => String(message.chat_id) === OWNER)?.text;
    assert.match(String(copy), /Website chat: the AI answered/);
    assert.match(String(copy), /face masks in Skincare/);

    aiReply = "HANDOFF";
    const unknown = (await chat("I want 500 boxes for a wedding")).body;
    assert.match(unknown.reply, /do not have the answer to that yet/);
    assert.equal(unknown.handoff, false);
  } finally {
    delete process.env.AI_API_KEY;
    delete process.env.TELEGRAM_BOT_TOKEN;
  }
});

test("website chat: with the AI off, an unknown question still gets a reply, and the contact form makes a ticket", async () => {
  aiCalls.length = 0;
  const unknown = (await chat("Do you sell face masks?")).body;
  assert.match(unknown.reply, /do not have the answer to that yet/);
  assert.equal(unknown.handoff, false);
  assert.equal(aiCalls.length, 0);
  const made = await call("POST", "/shop/messages", {
    name: "Sokha",
    phone: "012 345 678",
    subject: "Website chat",
    message: "Customer: Do you sell face masks?\nHelper: I am not sure about that one.",
  });
  assert.equal(made.status, 201);
  const { prisma } = await import("../../server/src/lib/prisma.js");
  const ticket = await prisma.supportTicket.findFirst({ where: { subject: "Website chat" } });
  assert.match(String(ticket?.description), /Do you sell face masks/);
});

test("website chat: a signed-in customer is not told to sign in", async () => {
  const before = await chat("How do I use a promo code?");
  assert.match(before.body.reply, /^Sign in, add products/);
  const shopper = { name: "Chat Shopper", email: "chat-shopper@example.com", password: "shopper-password" };
  assert.equal((await call("POST", "/shop/account/register", shopper)).status, 201);
  const promo = await chat("How do I use a promo code?");
  assert.match(promo.body.reply, /^Add products to your bag/);
  const refund = await chat("I want a refund");
  assert.match(refund.body.reply, /To ask for a refund: open My orders/);
});

test("website chat: the AI is told the shop's products and best sellers, without stock numbers", async () => {
  const { prisma } = await import("../../server/src/lib/prisma.js");
  const shopProduct = { category: "Finished Good", shopCategory: "Skincare", unitPrice: 4.5 };
  const tea = await prisma.product.create({ data: { ...shopProduct, name: "Rose Tea", sku: "CHAT-1", stock: 37 } });
  await prisma.product.create({ data: { ...shopProduct, name: "Mint Balm", sku: "CHAT-2", stock: 0 } });
  await prisma.salesOrder.create({
    data: {
      customer: "Sokha",
      totalAmount: 9,
      items: { create: { productId: tea.id, productName: tea.name, sku: tea.sku, quantity: 2, unitPrice: 4.5 } },
    },
  });
  process.env.AI_API_KEY = "ai-test-key";
  aiReply = "Our top product is Rose Tea, $4.50.";
  aiCalls.length = 0;
  try {
    const answer = (await chat("Do you have something for my mum?")).body;
    assert.equal(answer.reply, aiReply);
    assert.deepEqual(answer.products, [{ id: tea.id, name: "Rose Tea", price: 4.5 }]);
    // Telegram has no buttons of ours, so the customer gets web links.
    process.env.ADMIN_URL = "https://shop.example/admin";
    sent = [];
    await fromCustomer(555, "Which one is popular?");
    const told555 = sent.find((message) => String(message.chat_id) === "555")?.text;
    assert.ok(String(told555).endsWith(`https://shop.example/shop#product/${tea.id}`), String(told555));
    const told = JSON.stringify(aiCalls[0].body);
    assert.match(told, /Best sellers \(most ordered first\): 1\. Rose Tea/);
    assert.match(told, /Rose Tea \| Skincare \| \$4\.50 \| in stock/);
    assert.match(told, /Mint Balm \| Skincare \| \$4\.50 \| sold out/);
    assert.doesNotMatch(told, /\b37\b/);
  } finally {
    delete process.env.ADMIN_URL;
    delete process.env.AI_API_KEY;
  }
});

test("chat and bot: best sellers and new products come from the shop list, in the customer's language, without the AI", async () => {
  const { prisma } = await import("../../server/src/lib/prisma.js");
  const shop = { category: "Finished Good", shopCategory: "Skincare", unitPrice: 5, stock: 3 };
  const loaf = await prisma.product.create({ data: { ...shop, name: "Test Item For Payments", sku: "TOP-1" } });
  const cream = await prisma.product.create({ data: { ...shop, name: "Night Cream", sku: "TOP-2" } });
  const soap = await prisma.product.create({ data: { ...shop, name: "Oat Soap", sku: "TOP-3" } });
  await prisma.product.create({ data: { ...shop, name: "Sold Out Oil", sku: "TOP-4", stock: 0 } });
  for (const [product, quantity] of [
    [loaf, 9],
    [cream, 4],
    [soap, 2],
  ] as const) {
    await prisma.salesOrder.create({
      data: {
        customer: "Sokha",
        totalAmount: 5,
        items: {
          create: { productId: product.id, productName: product.name, sku: product.sku, quantity, unitPrice: 5 },
        },
      },
    });
  }
  aiCalls.length = 0;
  const best = (await chat("What are your top products?")).body;
  assert.match(best.reply, /^Our best sellers: 1\. Night Cream \(\$5\.00\) 2\. Oat Soap/);
  assert.doesNotMatch(best.reply, /Test Item/, "a test item is never named");
  assert.deepEqual(
    best.products?.slice(0, 2).map((product: { name: string }) => product.name),
    ["Night Cream", "Oat Soap"],
  );
  assert.match((await chat("តើផលិតផលណាលក់ដាច់បំផុត?")).body.reply, /^ផលិតផលលក់ដាច់បំផុត/);
  assert.match((await chat("Can you recommend something?")).body.reply, /^Our best sellers/);
  assert.match((await chat("Any new products?")).body.reply, /^Our newest products: 1\. Oat Soap/);
  assert.match((await chat("gift ideas")).body.reply, /^Our best sellers/);
  const loose = (await chat("do you have any products with good quality")).body;
  assert.match(
    loose.reply,
    /^Our best sellers/,
    "a product question the AI cannot answer shows products, not the form",
  );
  assert.equal(loose.handoff, false);
  const cheap = (await chat("which items are cheaper now")).body.reply;
  assert.match(cheap, /^Our lowest prices: 1\. Rose Tea \(\$4\.50\)/);
  assert.doesNotMatch(cheap, /Test Item/);
  assert.doesNotMatch(
    (await chat("Is the best seller refund possible?")).body.reply ?? "",
    /best sellers:/,
    "problems keep their answer",
  );
  await prisma.product.create({ data: { ...shop, shopCategory: "Shoes", name: "Red Heels", sku: "TOP-5" } });
  const shoes = (await chat("best sellers of shoes")).body.reply;
  assert.equal(shoes, "Our best sellers: 1. Red Heels ($5.00)", "only the type asked for");
  assert.doesNotMatch((await chat("best skincare products")).body.reply, /Red Heels/);
  assert.equal(aiCalls.length, 0);
});

test("chat and bot: asking about promotions gives the shop's offers with links, without the AI", async () => {
  const { prisma } = await import("../../server/src/lib/prisma.js");
  await prisma.shopSlide.deleteMany();
  await prisma.shopSlide.create({ data: { label: "Discount", title: "Heels", section: "Shoes", image: "x" } });
  aiCalls.length = 0;
  const web = (await chat("Any promotion now?")).body;
  assert.match(web.reply, /current offers/);
  assert.deepEqual(web.offers, [{ title: "Discount: Heels", path: "shop/Shoes" }]);
  assert.match((await chat("តើមានប្រូម៉ូសិនទេ?")).body.reply, /ប្រូម៉ូសិនបច្ចុប្បន្ន/);
  assert.match((await chat("How do I use a promo code?")).body.reply, /Promo code box/, "codes keep their answer");

  process.env.ADMIN_URL = "https://shop.example/admin";
  sent = [];
  try {
    await fromCustomer(556, "any sale?");
    const told = String(sent.find((message) => String(message.chat_id) === "556")?.text);
    assert.match(told, /Discount: Heels\nhttps:\/\/shop\.example\/shop#shop\/Shoes$/);
    assert.equal(aiCalls.length, 0);
  } finally {
    delete process.env.ADMIN_URL;
    await prisma.shopSlide.deleteMany();
  }
});

test("website chat: empty, too long and broken requests are refused with a clear message", async () => {
  assert.equal((await chat("   ")).status, 400);
  assert.equal((await chat(42)).status, 400);
  const long = await chat("a".repeat(501));
  assert.equal(long.status, 400);
  assert.match(long.body.error ?? long.body.message, /under 500/);
  assert.equal((await chat("hello", [{ from: "robot", text: "x" }])).status, 400);
  assert.equal((await chat("hello", "not a list")).status, 200, "a missing history is simply empty");
});

test("website chat: one visitor cannot send endless messages", async () => {
  let refused = 0;
  for (let index = 0; index < 40; index += 1) {
    if ((await chat("hello")).status === 429) refused += 1;
  }
  assert.ok(refused > 0, "after about 30 messages the visitor must wait");
});
