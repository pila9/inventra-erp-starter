# Business guide: how the shop and the admin work

This guide explains **what the system does** and **how a day of business flows through it**. It is written
for owners, managers and staff, not programmers. Developers: see [DEVELOPER-GUIDE.md](DEVELOPER-GUIDE.md).

The project has two websites that share one database:

| Website | Address | Who uses it |
| --- | --- | --- |
| **Online shop** (Peace LiLy) | `/` or `/shop` | Customers. Women's and girls' clothes, shoes, skincare, bags. |
| **Admin** (ERP) | `/admin` | Owner, managers and staff. Never linked from the shop. |

Live site: https://inventra-erp-starter.vercel.app. Local: `http://localhost:5178`.

---

## 1. The big picture

```
Staff add products ──► Product shows in the shop ──► Customer orders ──► Customer pays
        ▲                                                                      │
        │                                                                      ▼
 Stock goes down ◄── Staff fulfil the order ◄── Staff check the payment ◄──────┘
        │
        └─► Reports and Dashboard show sales, stock and what needs attention
```

Everything staff do in the admin (add, edit, delete, sign in) is written to the **Activity log**, which only
administrators can read.

---

## 2. Admin side (`/admin`)

### 2.1 Signing in and roles

Staff sign in with **email and password**. There are three roles. An administrator can change any person's
access one screen at a time in **User Access**.

| Screen | Admin | Manager | Staff |
| --- | :-: | :-: | :-: |
| Dashboard | yes | yes | yes |
| Inventory | yes | yes | yes |
| Orders | yes | yes | yes |
| Support | yes | yes | yes |
| Promotions | yes | yes | no |
| Production | yes | yes | no |
| Reports | yes | yes | no |
| Settings | yes | yes | no |
| User Access, Activity log | yes | no | no |

Rules worth knowing:
- Only administrators can add people, reset passwords, or see the Activity log.
- Disabling a person, or changing their password, signs them out everywhere at once.
- There is no "forgot password" email. An administrator sets a new password in User Access. Keep a recovery
  plan for the first administrator.
- The sign-in page shows **demo login buttons** while `VITE_SHOW_DEMO_LOGINS` is not `false`. Anyone can use
  them. Turn them off before real customers arrive (see the launch checklist).

### 2.2 Dashboard

One page that answers "what needs me today?": stock value, low and out-of-stock items, sales of the last 14
days, orders waiting to be fulfilled, planned production, open support tickets, and recent orders and tickets.
Every tile links to the screen where you fix it.

### 2.3 Inventory

The list of every product (stock, incoming, price, alert level).

- **Add Product**: name, SKU (a code that is different for every product), category, price, stock, alert level.
  Only **Finished Goods** can be sold online.
- **Online shop section** (inside the product form): choose Dresses, Clothing, Shoes, Skincare or Accessories to
  show the product in the shop. "Not sold online" hides it. Also size, color, description and a **photo**.
- **Colors and sizes**: products with the same name show as one item in the shop with a choice of color and
  size. Use **Add color** to create another color quickly. Add one photo per color.
- **Photos**: click a thumbnail in the list to see it big. In the form, click the preview to enlarge it.
- **Record sale / Receive stock**: manual stock changes (for walk-in sales and deliveries).
- **Import Excel**: add many products at once. See 2.3.1.
- **Add by photo** (its own screen in the menu): upload product photos with a price. The AI suggests the name, section,
  color and description; staff check them, type sizes and stock (for example `S 3, M 5`) and press **Add to shop**.
  Nothing is added before that. It needs the AI key, and each photo counts toward the daily AI limit.
- **Export CSV**: download the current list.
- **Shop slides**: the pictures that slide across the shop's home page.

#### 2.3.1 Importing products from Excel

1. Inventory → **Import Excel** → **Download example Excel file**.
2. Fill the **Products** sheet. The **How to fill** sheet explains each column.
3. Upload the file (`.xlsx` or `.csv`), check the preview, press **Add products**.

| Column | Must fill? | Notes |
| --- | :-: | --- |
| Name | **Yes** | As customers see it. |
| SKU | **Yes** | Unique. A SKU you already have **updates** that product instead of adding a new one. |
| Category | **Yes** | Your own group (for example Dresses). |
| Unit price | **Yes** | Number only. |
| Stock | No | Empty = 0 for a new product. Empty on an old product keeps its current stock. |
| Low-stock alert at | No | Empty = 5. |
| Shop section | No | Dresses, Clothing, Shoes, Skincare or Accessories. Empty = not shown in the shop. |
| Size, Color, Description | No | Optional. |
| Photo link | No | A web address that opens the picture itself (JPG, PNG or WebP, up to 3 MB). Empty = no photo. |

Good to know:
- Up to 500 rows per upload. With photo links, about 100 to 150 per upload is safer.
- Bad rows are skipped and listed ("Row 7: Unit price must be…"); good rows are still added.
- A photo link that does not work only skips that photo. Google Drive, Facebook and Instagram links usually
  open a web page, not a picture. Use "Copy image address".

### 2.4 Orders

Orders come from the shop (customers) or are typed in by staff (**New order**, for phone and walk-in sales).

**Order status** (the work):

```
OPEN ──► PROCESSING ──► FULFILLED
  └────────────┴──────► CANCELLED
```

- **Process**: staff started preparing it.
- **Fulfill**: goods are handed over. This is the moment **stock goes down**, all items at once. If any item is
  short, nothing changes and the order stays open. Stock is not reserved before this, so it is checked again at
  fulfilment.
- **Cancel**: only for orders not yet fulfilled.

**Payment status** (the money, tracked separately from the work):

| Label | Meaning |
| --- | --- |
| Unpaid | No money confirmed yet. |
| Customer paid? | The customer pressed "I have paid" and sent a transaction number. **Not proof.** Check your bank first. |
| Payment problem | Staff wrote a message the customer sees (for example "amount was too low"). |
| Paid | Staff pressed **Mark as paid** after seeing the money. ABA PayWay does this automatically. |
| Refunded | Staff recorded money sent back. |

Other order actions: **Invoice** (printable), **Check PayWay**, **Refund**, **Say no to refund**, **Customers**
(saved customer records), **Export CSV**.

**Refunds**: the system only keeps a **record** of money you sent back by hand; it never moves money.
When recording one, staff choose the amount (not more than the total), a note, whether to cancel the order,
and whether to put the goods back into stock (only possible once per order). A customer can **ask** for a
refund from My orders; staff either refund or **Say no** with a reply the customer can read.

### 2.4.1 Promo codes (Promotions screen)

A promo code gives a shop customer money off their bag. They type it in the **Promo code** box in the bag, on the
website or in the phone app. You make and manage the codes in **Promotions**.

**To make a code:** open **Promotions**, press **New code**, and fill in:

| Box | What it means |
| --- | --- |
| Code customers type | For example `WELCOME10`. Letters, numbers, - and _ only. Customers can type it in small or capital letters. You cannot change the code later; make a new one instead. |
| Discount type and amount | **Percent off** (for example 10 means 10% off) or **Dollars off** (for example 5 means $5 off). |
| Smallest order (optional) | The goods in the bag must cost at least this much. |
| First day, Last day (optional) | The days the code works. The last day counts in full. |
| Most times it can be used (optional) | After this many orders the code stops working for everyone. |
| Each customer can use it only once | Tick it for welcome offers. |
| Switched on | Untick to pause a code without deleting it. |
| Note for your team | Only you see this, for example "Facebook giveaway". |

The table shows how many orders used each code. **Switch off** pauses a code, **Edit** changes it, and the bin
deletes it (orders that already used it keep their discount).

Good to know:
- The discount comes off the price of the goods. It can never make an order cost less than $0.
- The discount is worked out again by the server when the order is placed. Nobody can type their own discount.
- A use is counted only when an order is really placed. Looking at a code in the bag counts nothing.
- A cancelled order still counts toward "most times it can be used", but the customer may use a "once only" code
  again.
- On an order, the **Orders** screen, the invoice, the Telegram alert and the customer's **My orders** all show the
  code and the money it took off. The order total is what the customer pays, and what PayWay charges.
- Giving a friend a personal code ("referral") is not built yet.

### 2.5 Production

For businesses that make what they sell. A production order says "make N of this product from these
materials".

- **Planned**: nothing changes in stock.
- **Complete**: the materials are taken out of stock and the finished goods are added, in one step. If a
  material is short, nothing happens.
- **Cancel**: only planned orders, no stock change.

### 2.6 Reports

Fulfilled sales for a date range: revenue, order count, units sold, average order, daily revenue, top
products, plus analysis tables. **Export CSV** gives the order lines.

### 2.7 Support

Customer help requests with category, priority, status (open, in progress, resolved) and notes.
Messages from the shop's Contact page and the phone app arrive here. A customer only needs to give ONE way to
reach them: phone number, Telegram name or email. Open a ticket and tap **Telegram**, **Call** or **Email** to
answer them where they already are. If Telegram alerts are set up, you also get a Telegram message
the moment a customer writes.

#### Telegram helper bot

A bot that answers simple questions on Telegram, and calls you when it cannot.

- Customers write to the bot. If their message has one of the words you set (like "delivery"), the bot sends your
  answer. Set the words and answers in **Support → Telegram helper bot → New answer**.
- Press **Add starter answers** for 13 ready-made ones: delivery, payment, how to order, promo codes, contact, and
  the usual problems (refund or damaged item, paid but not confirmed, change or cancel an order, where is my order,
  forgot password, promo code not working). Change the words to suit your shop, and Khmer words can be added too.
- The starter answers include common **Khmer** words too, so customers can write in Khmer. Please ask a Khmer speaker
  to check them. Pressing **Add starter answers** again adds the Khmer words to answers you already have, without
  changing your own words or answers. The answers themselves are still in English until you write Khmer ones.
- When a customer presses **Start**, the bot shows tap buttons for the main topics (the first word of each answer).
  Tapping a button asks that question. To change a button's name, put the word you want first in that answer's words.
- **Chat bubble on the website.** Every shop page has a chat bubble (bottom right). Visitors get the same answers as the
  Telegram bot, and the AI if you turned it on. With the AI on, the website and app chat
  answer any question; facts about your shop still come only from your answers and product list. The chat always replies itself and never asks for contact details.
  When nothing can answer, or the answer is for a problem, you get a Telegram note ("Website chat: please check
  this"). It shows the customer's name and contact only if they are signed in, so others cannot be called back.
  Each AI answer in the bubble is copied to you on Telegram ("Website chat: the AI answered") so you can
  check it. A visitor can send about 30 messages per 15 minutes, and the daily AI limit is shared with the bot.
- **Put the shop on the phone, free.** Customers do not need the App Store or Google Play. On the shop's Help & contact
  page (and in the footer on phones) they see how to add the shop to their home screen: Android shows an "Install the
  app" button, and iPhone shows "Share, then Add to Home Screen". It opens full screen with your flower icon, and the
  chat, the AI and Khmer work the same. Share the link `https://inventra-erp-starter.vercel.app/shop#contact` to
  show customers. Nothing is published and nothing costs money. The Flutter phone app is a separate thing for the
  stores, and it needs paid Apple and Google accounts.
- **Telegram from the website chat.** The website chat has a "Chat on Telegram instead" button at the top when a
  Telegram link is set in Settings. Customers who tap it talk to the Telegram helper bot.
- **Chat in the phone app.** The app has the same chat, opened with the round chat button on the Home, Shop and Account
  tabs. It gives the same answers, uses the same AI and the same limits, and it does not ask for contact details either.
  Customers need the new app version to see the chat.
- **Promotions in chat.** When a customer asks about a promotion, discount or sale, the website chat, app chat and
  Telegram bot reply with the offers on your home page slider, each with a link to its section. Change the slides in
  admin to change the answer. Questions about a promo code keep their own answer. No AI is used.
- **AI helper (optional).** When no keyword matches, an AI can answer from your own answers and your phone, email and
  address in Settings, and from your shop's products (name, price, size, color, in stock or sold out, and your best
  sellers by number ordered, never stock or sales counts). When an answer names products, the customer also gets a
  link to each one (up to 3): buttons in the website chat, web links in Telegram. It is off until you add a key. It quotes only listed
  prices, never promises refunds or delivery times, and it hands problems to you like before. For now every AI answer is also copied to you on Telegram ("The AI answered this") so you
  can check it. It costs a little per question; a daily limit (default 200) stops it from costing more. Customers'
  words go to the AI company, so mention this in your privacy policy. Try it with `/test` first.
- Answers marked **Tells you too** are for problems: the bot sends the answer, then also messages you and opens a
  ticket in Support, so you finish the job. Tick **Also tell me on Telegram** on any answer to do the same.
- You can write {phone}, {address}, {email} or {shop} in an answer. The bot fills them in from Settings.
- To try the bot yourself, write `/test` and a question to it, for example `/test where is my order`. It shows you
  what a customer would get. Nothing is sent to anyone and no ticket is made. (Your own Telegram account is the
  owner, so it is never treated as a customer.)
- If the bot has no answer, it tells the customer "I have asked the owner", and you get a Telegram message from the
  bot. **Reply to that message** and your reply goes to the customer. The question also appears in Support.
- It needs a one-time setup: make a bot with @BotFather, give its token to your developer, press **Connect** in
  Support, and press **Start** on the bot yourself.
- It does not understand meaning, only the words you listed. Add more words over time from what customers ask.

### 2.8 Settings

Settings opens a sub-menu: Business profile, Inventory alerts, KHQR payment, Bank accounts and Maintenance.

- **Business details**: name, email, phone, address, Telegram, WhatsApp, Facebook (shown in the shop footer
  and Contact page, and used for the chat buttons).
- **Default low-stock alert** for new products (does not change existing products).
- **KHQR code**: upload your own payment QR picture. Customers see it after ordering.
- **Bank accounts**: bank name, account name, account number for bank-transfer payments.
- **Maintenance mode** (in the Settings sub-menu): tick it and
  save to close the online shop. Customers see a "back soon" page with your
  message and contacts, and new orders are refused (also from the phone app). The admin keeps working, and the
  privacy and data deletion pages stay open. The Telegram bot keeps answering. Untick and save to reopen.

### 2.9 Activity log (administrators only)

Who signed in and what they changed, newest first. Filter by person, action, area and dates.

- Recorded: sign-ins, failed sign-ins, sign-outs, password changes, and every add, edit or delete in
  Inventory, Orders, Customers, Production, Support, Settings, Shop slides and User Access.
- Each line: when, who (name and email), what happened, area, and the address it came from.
- Never recorded: passwords, photos, payment details. Refused requests are not recorded. Lines cannot be
  edited or deleted from the app, and they stay after a person is removed.
- It starts from the day it was turned on. It cannot show earlier history.

---

## 3. Customer side (the shop)

### 3.1 Browsing

Home page with sliding promotions, sections (Dresses, Clothing, Shoes, Skincare, Accessories), search,
product pages with color and size choices, a bag (cart), a Contact page and chat links. Customers never see
stock numbers. A product appears only if it is a **Finished Good** with a **shop section**.

### 3.2 Creating an account

Customers sign up with:
- **Phone number** (default) or **email**, plus a password, or
- **Continue with Google** or **Continue with Facebook** (buttons appear only when the keys are configured).

Details:
- Phone numbers are saved as `+855…`. There is no SMS check yet, so a phone number is not proof of identity.
- Social accounts are **never merged automatically by email**. If the email already has an account, the
  customer signs in the old way first, then uses **Connect Google/Facebook** in My profile.
- There is no forgot-password feature for the shop yet.
- Customer accounts are separate from staff accounts. A customer can never reach `/admin`.

### 3.3 Placing an order

The bag needs a signed-in account. If they have a promo code, they type it in the **Promo code** box in the bag and press
**Apply**: the discount and the new total show at once, and **Remove** takes it off. At checkout the customer enters
delivery details and picks how to pay:

| Method | What happens |
| --- | --- |
| **Cash on delivery** | Pay when the goods arrive. Staff press **Mark as paid** after collecting. |
| **KHQR** | The shop's QR code appears after ordering. The customer scans it in any banking app, then presses "I have paid" with the transaction number. Staff verify and mark paid. |
| **Bank transfer** | Bank name, account name and number appear after ordering. Same "I have paid" step. Staff verify and mark paid. |
| **ABA PayWay** | A QR created for exactly this order. When paid, the order becomes **Paid automatically**. Appears only when PayWay keys are set. |

While demo logins are on (public demo site), the QR and bank pages warn customers **not to send real money**,
because anyone could have changed the payment details.

### 3.3.1 Sharing a product

Every product page has a **Share** button (website and phone app). On a phone it opens the usual share sheet
(Messages, Telegram, WhatsApp…); on a computer it copies the link and says "Link copied". A friend who opens the
link lands on that product in the shop. (Personal referral codes are planned for later.)

### 3.4 After ordering

**My orders** shows each order with its status and payment state, any message from staff about a payment
problem, the payment instructions again, and **Ask for a refund**. **My profile** holds name, phone, address,
password (for non-social accounts) and **Connected accounts**.

---

## 4. Money and payments: what is real today

| Method | Takes real money? | Needs |
| --- | :-: | --- |
| Cash on delivery | Yes | Nothing. |
| KHQR (your own QR) | Yes | Upload your real QR in Settings; turn demo logins off. |
| Bank transfer | Yes | Real accounts in Settings; turn demo logins off. |
| ABA PayWay **sandbox** | **No** | Test keys only; the real ABA app cannot pay a sandbox QR. |
| ABA PayWay **live** | Yes | Production credentials from ABA (`paywaysales@ababank.com`) and `PAYWAY_BASE_URL`. |

---

## 5. Launch checklist (before real customers)

- [ ] Create your own administrator account in User Access, then set `VITE_SHOW_DEMO_LOGINS=false` (this also
      unlocks the demo accounts so you can disable them).
- [ ] Replace the made-up contact details, address and chat links in **Settings**.
- [ ] Upload your real **KHQR** code and real **bank accounts** in Settings.
- [ ] Delete test products (for example "Payment Test Item") and test orders.
- [ ] ABA PayWay: get production keys, set `PAYWAY_BASE_URL`, test with a small real payment. Until then the
      test option shows a warning.
- [ ] Facebook sign-in: the Meta app starts in test mode (only testers). Publishing needs a privacy-policy
      page and may need review. Google: press **Publish app** in the consent screen for everyone to use it.
- [ ] Decide how a lost administrator password is recovered.

## 6. Glossary

| Word | Meaning |
| --- | --- |
| SKU | A short unique code for one product (and one color/size of it). |
| Finished Good | A product you sell. Raw Materials and Work in Progress are never shown in the shop. |
| Fulfill | Hand over the goods; stock goes down. |
| Incoming | Stock ordered from suppliers but not received yet. |
| Low-stock alert | The stock level where a product is flagged. |
| Promo code | A code a customer types in the bag for money off. Made in Promotions. |
| KHQR | Cambodia's shared QR payment standard. |
| PayWay | ABA Bank's online payment service. |
