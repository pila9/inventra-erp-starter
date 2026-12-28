# Developer guide

How the code is built, configured, deployed and maintained. For what the product does, read
[BUSINESS-GUIDE.md](BUSINESS-GUIDE.md) first. Day-to-day coding rules are in [../CONTRIBUTING.md](../CONTRIBUTING.md);
this guide is the map that connects everything.

## 0. Set up on a new computer (about 10 minutes)

```bash
git clone https://github.com/pila9/inventra-erp-starter.git
cd inventra-erp-starter
npm install
cp .env.example .env     # then fill in .env (see below)
npm run db:push          # creates the local SQLite database
npm run db:seed          # sample products
npm run dev              # open http://localhost:5178/shop and /admin
npm run verify           # should pass before you change anything
```

Needs Node 20+ and npm. **Not in git, and must be brought over by the owner:**
- `.env` (secrets). Copy it with AirDrop, a USB drive or a password manager. Never email or chat it. For a
  fresh setup you only need `AUTH_SETUP_SECRET` (create the first admin on the sign-in screen) or the demo
  logins; the Google, Facebook and PayWay keys are optional.
- Access to **GitHub** (`pila9/inventra-erp-starter`), **Vercel** (team `pila2`), **Neon** (database) and the
  **Google / Meta / ABA** consoles. Sign in with the owner's accounts on that computer.
- The **live database**. A clone uses its own local SQLite file with sample data. Do not point a local `.env`
  at the live Neon database.

Working with an AI tool: open the project folder and let it read `CLAUDE.md`, this guide and the business guide.

## 1. Stack

| Part | Technology |
| --- | --- |
| Customer shop (`web/`) | Next.js 16, React 19, plain JavaScript and CSS (no UI framework) |
| Admin (`src/`) | React 18, Vite, plain JavaScript and CSS |
| API | Express 4 + TypeScript (ES modules; imports end in `.js`) |
| Database | Prisma 6. **SQLite** locally, **PostgreSQL (Neon)** in production |
| Hosting | Vercel: the Next.js site (which also serves the built admin files) + one serverless function (`api/index.ts`) for the API |
| Tests | `node:test` through `tsx` (API tests use a temporary SQLite file) |
| Libraries worth knowing | `read-excel-file` / `write-excel-file` (Excel import and example file), `lucide-react` (icons) |

Node 20+ and npm are required.

## 2. The two websites

| Site | Technology | Code | Address |
| --- | --- | --- | --- |
| Customer shop | **Next.js** (App Router, React 19, plain JavaScript) | `web/` | `/` (goes to `/shop`) and `/shop/...` |
| Admin ERP | Vite + React 18 single-page app | `index.html`, `src/main.jsx` → `src/App.jsx` → `src/Workspace.jsx` | `/admin` |

Both call the same API under `/api` (Express, `server/`).

**Shop addresses** (real paths, so Google and link previews work):

| Address | Page |
| --- | --- |
| `/shop` | Home (slides, sections) |
| `/shop/all`, `/shop/Dresses` (any section) | Catalog |
| `/shop/p/<id>` | Product (`<id>` is the lowest product id of the item) |
| `/shop/search?q=...` | Search (not indexed) |
| `/shop/bag`, `/shop/account` | Bag and checkout, sign in / My orders (not indexed) |
| `/shop/contact`, `/shop/privacy`, `/shop/delete-data` | Help and policy pages |
| `/sitemap.xml`, `/robots.txt` | For search engines (built from the live catalog) |

- Old links like `/shop#product/12`, `/shop#shop/Dresses`, `/shop?signin=connected#account` still work: the page
  (`ShopShell.jsx`) reads the `#hash` once and moves to the new path (`web/lib/routes.js`, tested in
  `tests/web/routes.test.js`). The phone app, the Telegram helper bot and the server's social sign-in return still use
  the old style on purpose, so they keep working unchanged.
- The product pages and lists are **rendered on the server** with the title, description, canonical address, Open Graph
  and Twitter tags and product JSON-LD (`web/app/shop/p/[id]/page.jsx`). Sign-in, bag and checkout run in the browser.
  The server fetches `GET /api/shop` (`web/lib/serverApi.js`) on every visit, so prices and stock are never stale.
- Shared shop state (products, bag, signed-in customer) lives in `components/ShopProvider.jsx`; `components/Views.jsx`
  connects each page to it. The older shop components are in `web/components/`, the styles in `web/app/shop.css`.
- `web/hooks/`, `web/lib/format.js`, `client.js` and a few more files are **copies** of small admin helpers from `src/`
  (the shop must not depend on the admin code). Fix a bug in both if it applies to both.
- Admin navigation uses hashes (`/admin#inventory`). The admin is built by Vite (`base: "/admin/"`) **into
  `web/public/admin`**, so the Next.js site serves it as plain files (`X-Robots-Tag: noindex` is set in
  `web/next.config.js`, and `robots.txt` disallows `/admin`).
- **Development:** `npm run dev` starts three programs. The address you open is `http://localhost:5178` (Next.js,
  `VITE_PORT`). It forwards `/api` to the API (`API_PORT`) and `/admin` to the Vite admin server (`ADMIN_PORT`,
  default `VITE_PORT + 1`). The `Host` header is kept as `localhost:5178`; the OAuth redirect address depends on it.
- **Production** is described in section 11 (`vercel.json`).

## 3. Repository map

```
api/index.ts            Vercel function entry (wraps server/src/app.ts)
app/                    Flutter customer app for iPhone and Android (section 15)
docs/                   This guide and the business guide
prisma/
  schema.prisma             SQLite schema (development, tests)
  schema.postgresql.prisma  PostgreSQL schema (production)  ← keep both in sync
server/src/
  index.ts              Starts the API locally (not used on Vercel)
  app.ts                Middleware order and router registration (read this first)
  config.ts             The ONLY place that reads environment variables
  seed.ts               Sample products for an empty database
  constants/access.ts   Roles and per-screen permissions (mirror: src/constants/access.js)
  lib/                  Shared helpers (errors, route wrapper, validation, sessions, rate limit,
                        images, public-image downloader, money, stock)
  middleware/           auth.ts (sessions + permissions), errorHandler.ts
  modules/<feature>/    One folder per feature: *.routes.ts, *.schema.ts, *.service.ts
src/
  Workspace.jsx         Signed-in admin shell: wires feature hooks, sidebar, screens
  config/modules.js     Sidebar entries and who may open them
  features/<screen>/    Page + dialogs + tables + use<Name>.js hook for one admin screen
  components/, hooks/, api/, utils/, constants/, styles/   Shared admin code
web/                    The customer shop (Next.js). Own package.json and node_modules
  app/                  Pages (App Router), layout, sitemap, robots, shop.css
  components/           Shop screens (client components) and the shared-state provider
  lib/, hooks/          Shop helpers (API client, cart, routes, server fetch)
  public/               manifest.webmanifest, icons/; admin/ is the generated admin build (not in git)
  scripts/dev.mjs       Starts Next.js with the ports from .env
tests/server, tests/web API tests and pure-function tests
```

### Server modules

| Module | Responsibility |
| --- | --- |
| `auth` | Staff login, logout, first-admin setup, change own password |
| `users` | Team accounts, roles, permissions (admin only). `users.demo.ts` protects demo accounts |
| `products` | Inventory CRUD, stock sales/receipts, photos, **Excel import**, **photo-from-link**, **ai-draft** ("Add by photo": the AI suggests name, section, color, description and a written price from a photo; saves nothing; needs `AI_API_KEY` and shares `AI_DAILY_LIMIT`) |
| `slides` | Shop home-page slides |
| `orders` | Sales orders, payment state, refunds, PayWay check |
| `customers` | Saved customer records used by orders |
| `production` | Production orders (consume materials, add finished goods) |
| `reports` | Sales reports and analysis |
| `support` | Tickets and team notes. A ticket has `email`, `phone`, `telegram`: all optional, at least one required (`parseSupportTicket`). Admin shows Telegram/Call/Email buttons (`src/features/support/contactLinks.js`) |
| `promos` | Promo codes: staff CRUD (`/api/promos`, permission `PROMOTIONS`) and the rules in `promos.service.ts` (`checkPromo`, `claimPromo`, `discountFor`) |
| `settings` | Business details, KHQR code, bank accounts, contact links |
| `payments` | ABA PayWay client (`payway.api.ts`) and order logic (`payway.service.ts`) |
| `shop` | Everything the customer side calls (see §6) |
| `activity` | Audit log: recording (`activity.service.ts`), sentence builder (`activity.describe.ts`), list API |

## 4. Request pipeline (`server/src/app.ts`)

```
cors → JSON parser (400 KB for /api/products and /api/settings/khqr, 32 KB elsewhere)
  ├─ public:  /api/health, /api/auth/*, /api/shop/*
  └─ protected: requireAuthentication → requireModulePermission → recordActivity
        → settings, users, support, products, orders, reports, production, activity
errorHandler
```

- **`requireModulePermission`** maps a URL prefix to a permission in `middleware/auth.ts`.
  **A prefix missing from that table is open to every signed-in staff user.** `/api/users` and `/api/activity`
  are additionally admin-only.
- **`recordActivity`** runs for every successful `POST/PATCH/PUT/DELETE` and writes a line to `ActivityLog`.
  To make a new action readable, add a rule in `activity.describe.ts` (otherwise it logs `METHOD /path`).
  It must never store request bodies or secrets. It reads only names, SKUs and quantities.
- Handlers use `route(async …)` and `throw new HttpError(status, message)`; there is no per-route `try/catch`.

## 5. Two separate login systems

| | Staff (admin) | Customers (shop) |
| --- | --- | --- |
| Tables | `UserAccount`, `AuthSession`, `UserModulePermission` | `ShopCustomer`, `ShopSession` |
| Cookie | `inventra_session` (HttpOnly, SameSite=Strict, 7 days) | `inventra_shop` (HttpOnly, SameSite=Strict) |
| Passwords | PBKDF2 hash (`lib/password.ts`); tokens stored hashed | same |
| Reaches `/api/*` protected routes | yes | **never** |

The customer **phone app** cannot use cookies, so it sends `X-Shop-Client: app` when signing in or registering and
is given the same session token in the reply body (`token`). It then sends `Authorization: Bearer <token>` on every
call. `shopTokenFrom` in `shop.session.ts` accepts either; sign-out and the 30-day expiry work the same for both.

**Google and Facebook in the app** use the phone's secure browser sheet and never put the session token in a web
address. The app keeps a random secret and sends its SHA-256 (`?app=<challenge>`) to `/api/shop/auth/:provider`. After
the normal OAuth round trip, the callback redirects to `peacelily://auth?code=<one-time code>`. The app then calls
`POST /api/shop/auth/app-exchange` with the code and its secret and gets the token. The code lasts 2 minutes, works
once, and is useless without the secret, so another app that catches the web address gains nothing. It is stored as a
short row in `ShopSession` (see `issueAppHandoff` and `redeemAppHandoff` in `shop.session.ts`). The Google and Facebook
console settings do not change: the redirect address is still the server's own `/callback`.

### Customer sign-in methods
- **Phone or email + password**: `shop.account.routes.ts`. Phones are normalised to `+855…` by
  `normalizePhone` (`shop.schema.ts`). `ShopCustomer.email` and `loginPhone` are optional but unique.
- **Google / Facebook**: server-side authorization-code flow in `shop.social.routes.ts` and `shop.social.ts`.
  - `GET /api/shop/auth/:provider` sets a short-lived `inventra_shop_state` cookie (SameSite=Lax, needed because
    the main cookie is Strict) and redirects to the provider.
  - `GET /api/shop/auth/:provider/callback` checks state, exchanges the code, reads the profile, then signs in
    or creates the customer, and redirects to `/shop#account?signin=<code>`.
  - The redirect URI is **built from the request** (`protocol + Host`): `https://<host>/api/shop/auth/<provider>/callback`.
    Register exactly that in the Google and Meta consoles for every host you use.
  - Social accounts have `passwordHash = ""` and are **never auto-linked by email**. Linking is done by the
    signed-in customer with `?connect=1`, carried in an HMAC-signed state cookie.
  - Buttons show only when `config.social(provider)` has both id and secret (`catalog.social` in `GET /api/shop`).

## 6. Shop API (`/api/shop`)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/` | Catalog (Finished Goods with a `shopCategory`, no stock numbers), business info, slides, banks, `social`, `payway` flags |
| GET | `/images/:id`, `/slides/:id`, `/khqr` | Pictures |
| POST | `/orders` | Place an order (signed-in customer). Optional `promoCode`; the server re-checks it and works out the discount. The reply has `totalAmount` (what is paid), `discountCode`, `discountAmount` |
| POST | `/promo/check` | `{ code, items }` → `{ code, type, value, subtotal, discount, total }`, or a plain-English 400. Signed-in customer, 30 tries per 15 minutes per address. Counts nothing |
| POST | `/messages` | Contact form → creates a Support ticket. Needs a name, a message and ANY ONE of `phone`, `telegram`, `email` (subject optional). Alerts the owner on Telegram |
| POST | `/register`, `/login`, `/logout`, `/password`; GET/PATCH `/` | Account (phone/email) |
| GET | `/orders` | My orders |
| POST | `/orders/:id/refund-request`, `/payment-sent`, `/payway`, `/payway/check` | Customer actions |
| GET | `/auth/:provider`, `/auth/:provider/callback` | Google / Facebook |

## 7. Data model (Prisma)

| Model | Notes |
| --- | --- |
| `Product`, `ProductImage` | `shopCategory != ""` and `category = "Finished Good"` → listed in the shop. Photo stored as a base64 data URL (≤ ~280 KB after browser resize) |
| `PromoCode` | `code` (unique, upper-case), `type` `PERCENT`/`FIXED`, `value`, `minOrderAmount`, `startsAt`/`endsAt`, `maxUses` (empty = no limit), `oncePerCustomer`, `active`, `usedCount`. Orders do not point at it (they copy `discountCode` and `discountAmount`), so deleting a code never changes an order |
| `SalesOrder`, `SalesOrderItem` | Item/price snapshots. `discountCode` and `discountAmount` record a promo code; `totalAmount` is always what the customer pays, so PayWay, refunds, reports and alerts need no special case. Work status (`OPEN/PROCESSING/FULFILLED/CANCELLED`) and money fields (`paidAt`, `paymentIssue`, `paymentRef`, refund fields, `restockedAt`) are independent |
| `PaywayPayment` | One per order: transaction id, QR, deeplink, expiry |
| `Customer` | Staff-side customer records |
| `ShopCustomer`, `ShopSession` | Shop accounts |
| `ProductionOrder`, `ProductionMaterial` | Bill of materials per order |
| `UserAccount`, `UserModulePermission`, `AuthSession` | Staff |
| `SupportTicket`, `SupportReply` | Support |
| `AppSettings` | Single row (`id = 1`): business details, default threshold, setup flag, maintenance mode and its message (`shop.maintenance.ts`) |
| `PaymentQr`, `BankAccount`, `ShopSlide` | Shop payment details and slides |
| `ActivityLog` | Audit log. No foreign keys, so lines survive deleted users |

## 8. Configuration

All API variables are read in `server/src/config.ts` (never elsewhere). The only exceptions are the few ports and addresses the shop website needs (`web/next.config.js`, `web/lib/serverApi.js`, `web/scripts/dev.mjs`); they hold no secrets. Copy `.env.example` to `.env`.

| Variable | Needed | Purpose |
| --- | :-: | --- |
| `DATABASE_URL` | yes | SQLite file locally (`file:./dev.db`); Neon **pooled** URL on Vercel |
| `DATABASE_URL_UNPOOLED` | prod | Neon direct URL (schema changes) |
| `API_PORT`, `VITE_PORT`, `ADMIN_PORT` | no | Dev ports (API 3001, shop 5178 in `.env.example`; admin defaults to `VITE_PORT + 1`) |
| `API_ORIGIN`, `SITE_ORIGIN` | no | Only for `web/`: where the API is, and the public address used in sitemap and tags. Both are worked out automatically on Vercel and locally; set them only if the API lives on another address |
| `AUTH_SETUP_SECRET` | first run | ≥ 32 random chars; used once by the setup screen to create the first admin |
| `VITE_SHOW_DEMO_LOGINS` | no | `false` hides demo buttons **and unlocks** the demo accounts. Build-time (`VITE_`), so redeploy after changing |
| `GOOGLE_CLIENT_ID` / `_SECRET` | no | Enables "Continue with Google" (both required) |
| `FACEBOOK_APP_ID` / `_SECRET` | no | Enables "Continue with Facebook" (both required) |
| `TELEGRAM_HELPER_BOT_TOKEN` | no | Token of the customer-facing helper bot (see "Telegram helper bot"). Read only in `server/src/config.ts` |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | no | Sends Telegram alerts for a new shop order, a confirmed PayWay payment and a customer saying they paid |
| `ADMIN_URL` | no | Admin address linked in Telegram alerts when testing locally. Not needed on Vercel |
| `PAYWAY_MERCHANT_ID`, `PAYWAY_API_KEY` | no | Enables ABA PayWay. Without both, the option is hidden |
| `PAYWAY_BASE_URL` | no | Empty = ABA **sandbox**. Set to the address ABA gives for live payments |

Rules:
- Never put secrets in `VITE_…` variables or commit them. Changing an environment variable on Vercel needs a
  **redeploy** to take effect.
- `config.shopPaymentsAreDemo` (serverless + demo logins on) makes the shop warn customers not to pay.
- Vercel project: team `pila2`, project `inventra-erp-starter`. Production = branch `main`.

## 9. Running, checking and testing

```bash
npm install
cp .env.example .env
npm run db:push        # create the SQLite database
npm run db:seed        # sample products (only if empty)
npm run dev            # web + API; open /admin and /shop
npm run verify         # lint + format check + tests + admin build + shop build (same as CI)
```

- The API restarts on every server file change. After `prisma generate` (schema change) restart the API
  (`touch server/src/app.ts`), or it keeps the old client and answers 500.
- Tests: `tests/server/api.test.ts` (end-to-end API, including phone/social sign-up with a mocked `fetch`,
  import, photo-link refusal of private addresses, activity log) and `tests/web/*` (pure functions: CSV/Excel
  parsing, example file round-trip).
- Prettier checks `src`, `server`, `tests`, so run `npm run format` before `verify`.

## 10. Changing the database (important)

1. Edit **both** `prisma/schema.prisma` and `prisma/schema.postgresql.prisma`.
2. Locally: `npm run db:push`, then restart the API.
3. **Vercel does not change the live database when it builds.** Before merging, apply the change to Neon
   (project `rapid-credit-68805864`, branch `production`, database `neondb`, SQL Editor).
   - Generate the SQL: `npx prisma migrate diff --from-schema-datamodel <old schema> --to-schema-datamodel prisma/schema.postgresql.prisma --script`
     (get the old schema with `git show main:prisma/schema.postgresql.prisma`).
   - Make it safe to re-run (`IF NOT EXISTS`) and wrap it in `BEGIN; … COMMIT;`.
   - Verify with `information_schema.columns` before merging.
4. Prefer **additive** changes (new nullable columns, new tables), so the old code keeps working while the new
   code deploys.
5. The `prisma/*.sql` and `prisma/import-to-live.sh` files are one-off live data scripts, not migrations.

## 11. Deploying

1. Branch → commit → PR to `main`. CI runs `npm run verify`.
2. Run the Neon SQL (§10) if the schema changed.
3. Merge. Vercel builds `main` and updates production. `vercel.json` defines two **services** in one project: `web` (Next.js in `web/`; its build command `npm run build:site` builds the admin into `web/public/admin` and then the shop) and `api` (`api/index.ts`, after `prisma generate` for PostgreSQL). `/api/*` goes to `api`, everything else to `web`. Vercel Services is a beta feature: check the preview deployment of a pull request (shop, `/admin`, sign-in, an order on a test database) before merging changes here.
4. Check `/api/health`, `/`, `/admin`, and the feature you changed.
5. Vercel "Checks failed/pending" on **preview** deployments of feature branches is a known, harmless pattern here.
   Do not poll the live site with `curl` in a loop; Vercel's security checkpoint will start returning 403.

## 12. How-to recipes

**Add an admin screen** → follow CONTRIBUTING.md ("Adding a module"), including the permission table in
`middleware/auth.ts` and a rule in `activity.describe.ts` for its write actions.

**Add a product field** → both Prisma schemas + Neon SQL; `ProductInput` and `parseProduct`
(`products.schema.ts`); `ProductFormModal`/`ShopFields`; if it should be importable, add header aliases in
`columnNames` (`importProducts.js`), the example file (`exampleFile.js`) and the business guide table.

**Change what a shop section is called** → `shopSections` in **both** `products.schema.ts` and
`src/constants/labels.js`, plus the heading matcher in `importProducts.js`.

**Promo codes.** `createOrder` (`orders.service.ts`) prices the items from the database, then calls `claimPromo` inside one
transaction: it re-checks every rule, adds one to `usedCount` with a single `UPDATE ... WHERE usedCount < maxUses`
(so two orders racing for the last use cannot both win), and, for `oncePerCustomer`, counts the customer's other orders
with the code again after that update holds the code's row. If the order then fails, the transaction rolls back and the
use is not counted. The discount is `discountFor`: percent or dollars, never more than the goods cost. Customers
type the code in any case; it is stored upper-case, and the code cannot be edited after creation. To add a new kind of rule,
change `checkPromo`, `parsePromo` (`promos.schema.ts`), the admin form (`PromoFormModal.jsx`) and the tests
in `tests/server/promo.test.ts`. Both clients ask `/promo/check` again whenever the bag changes and never compute a
discount themselves.

**Share product.** Web: `ShareButton.jsx` (share sheet, else copy; link is `<origin>/shop#product/<id>`). App:
`share_widgets.dart` (bottom sheet with "Copy link" and the phone's share sheet through `share_plus`; link is
`API_URL` + `/shop#product/<id>`).

**Add a payment method** → shop side: option in `CartPage.jsx` and instructions component; server side:
`shop.schema.ts` allowed values; admin side: `paymentState.js` if it changes how "paid" is decided.

**Add a sign-in provider** → `shop.social.ts` (URLs, scopes, profile mapping), `config.social`, a nullable unique
column on `ShopCustomer` in both schemas, the buttons in `AccountPage.jsx`, and the "Connected accounts" panel.

**Reset a staff password** → User Access in the app. Last resort: update `UserAccount.passwordHash` through a
script that uses `hashPassword` from `lib/password.ts`, then delete that user's `AuthSession` rows.

## 13. Security notes for maintainers

- Photo links are downloaded by the server (`lib/publicImage.ts`). Keep its protections: http/https only,
  ports 80/443, public IP addresses only (checked **when connecting**), 3 MB limit, 10 s timeout, max 3
  redirects, type checked from the file's first bytes. Do not loosen them.
- Excel/CSV parsing happens in the browser; the server revalidates every row with `parseProduct`.
- CSV export defuses formula injection (`utils/csv.js`).
- Login and setup are rate limited (`lib/rateLimit.ts`); behind Vercel the client address needs `trust proxy`.
- Staff routes and the shop never share sessions. Do not add a shop route under `/api` outside `/api/shop`.
- Keep secrets out of logs, chat and commits. If a secret is exposed, rotate it in the provider console, update
  the Vercel variable, and redeploy.

## 14. Known gaps (good next tasks)

- No SMS or email verification, and no forgot-password for shop customers or staff.
- Phone app (section 15): it is not in the App Store or Google Play (needs Apple and Google developer accounts).
- Facebook app is unpublished (needs privacy-policy and data-deletion pages, then Meta review); Google consent
  screen is in Testing mode until published.
- ABA PayWay is sandbox-only until production credentials are received; a full PayWay payment is unproven.
- PayWay has no callback yet: a payment is noticed (and the Telegram alert sent) when the shop page, app or
  admin next checks it.
- Photos are stored in the database (fine for hundreds of products; move to object storage if it grows).
- Activity log has no retention or export yet.
- Promo codes: a cancelled order does not give a use back to `maxUses` (it does for `oncePerCustomer`). **Referral codes** ("give a friend a code") are not built. Codes cannot yet be limited to some products or sections.

## 15. Customer phone app (`app/`)

A Flutter app (iPhone and Android) that talks to the same `/api/shop` API as the website. Staff keep one product list
and one set of orders. In maintenance mode it shows the same "back soon" message as the website
(`maintenance_screen.dart`). It shows the home slides, sections, product pages (color and size), the bag, checkout with
cash on delivery or KHQR, sign-in or sign-up with phone, email, Google or Facebook, profile, and order history.

| File (`app/lib/`) | Job |
| --- | --- |
| `api.dart` | All server calls. Keeps the token in the phone's secure storage. `API_URL` sets the server. |
| `models.dart` | Data classes and `groupProducts` (a copy of `web/lib/catalog.js`; change both together). |
| `state.dart` | Shared state: catalog, signed-in customer, bag. |
| `chat_screen.dart` | The chat with the shop's helper (`POST /api/shop/chat`, same as the website bubble). A floating button on Home, Shop and Account opens it (`main.dart`; not on Bag, so it never covers Place order). Its hand-off form posts to `/api/shop/messages` with subject "App chat". |
| `share_widgets.dart` | The Share button on a product (copy link or the phone's share sheet). |
| `*_screen.dart`, `widgets.dart`, `theme.dart` | Screens and the pink "Peace LiLy" look. The bag has the promo code box (`PromoBox` in `bag_screen.dart`; state in `state.dart`). |

Run it (Flutter is installed with `brew install --cask flutter`):

```bash
cd app && flutter pub get
flutter run --dart-define=API_URL=http://localhost:3002      # iPhone simulator, with `npm run dev` running
flutter run --dart-define=API_URL=http://10.0.2.2:3002       # Android emulator (10.0.2.2 is this computer)
flutter run                                                  # uses the live shop
flutter test && flutter analyze                              # checks
```

**Payments, refunds and contact.** The app has the same ways to pay as the website: cash on delivery, ABA PayWay
(QR plus "Open ABA Mobile", checked every 5 seconds), bank transfer (account details, copy button, "I have paid"),
and KHQR. Widgets are in `app/lib/payment_widgets.dart`. "My orders" shows payment problems, refunds, "Ask for a
refund", and the Account page has change password (not for Google/Facebook accounts) and a Contact screen with chat links.

**Icon and splash screen.** The pictures (a white flower on the shop's rose color) are drawn by code, not edited by
hand. To change them, edit `app/tool/generate_icons_test.dart`, then:

```bash
cd app && flutter test tool/generate_icons_test.dart && dart run flutter_launcher_icons && dart run flutter_native_splash:create
```

iOS keeps the old launch screen on phones that already have the app: delete and reinstall the app to see a change.
Use `flutter run -d <device id>` (see `flutter devices`): plain `flutter run` waits for a number to be typed and blocks
other Flutter commands until it is answered.

Notes: the default `API_URL` is the live shop, so a plain `flutter run` creates **real** orders. Plain `http://` is only
for the local test server; the live shop is `https`. App changes do not deploy anything: a release build for the
stores is made with `flutter build ipa` or `flutter build appbundle`.

### Install the shop on a phone (free, no stores)

The shop is installable from the browser: `web/public/manifest.webmanifest` (name, `start_url` `/shop`, `standalone`, colors),
icons in `web/public/icons/` (made from `app/assets/brand/icon.png`, 192, 512 and the 180 px iPhone icon) and the tags in
`web/app/layout.jsx`. The admin page has none. Next.js serves `web/public/` from the site root.
`web/lib/install.js` decides what to show (`installAdvice`, tested), `useInstall.js` listens for the browser's
`beforeinstallprompt`, and `InstallTip.jsx` shows the steps on the Help page and a link in the footer. There is no service
worker, so the shop is not available offline. If the icon changes, make the three sizes again with `sips -z`.

## Telegram helper bot

A second bot, for customers (the first one only sends alerts to the owner). Code: `server/src/modules/helperbot/`.

- Setup: make a bot with @BotFather, put its token in Vercel as `TELEGRAM_HELPER_BOT_TOKEN`, redeploy, then in admin
  **Support → Telegram helper bot** press **Connect** (it calls Telegram `setWebhook` for `/api/telegram/webhook`).
  The owner must press **Start** on the bot once: their chat (`TELEGRAM_CHAT_ID`) receives the hand-offs.
- `POST /api/telegram/webhook` is public but checked by Telegram's secret header. The secret is an HMAC of the token,
  so there is no second setting. Messages are always answered with 200, or Telegram would resend them.
- A customer message is matched against `BotAnswer` rows (keywords, comma separated; the answer with most matching
  words wins). No match: the customer is told the owner was asked, a Support ticket is made (telegram = @username or
  the chat number), and the owner gets a message ending in `Chat: <id>`. The owner **replies to that message** and
  the bot sends the reply to that chat. Nothing is stored for this: the chat id travels in the message text.
- Matching: English keywords must start a word (`ship` finds `shipping`, `hi` does not find `this`); words of 3
  letters or fewer must be whole words; other writing (Khmer) matches anywhere. The older answer wins a tie.
- `alertOwner` answers send the answer, then open a ticket and message the owner (problems). `POST /api/support/bot/starter`
  adds the ready-made list in `helperbot.starter.ts` (skips ones already there). `{phone}` `{address}` `{email}`
  `{shop}` in an answer come from Settings.
- The owner's own chat (`TELEGRAM_CHAT_ID`) is never a customer. `/test <question>` from it is a dry run: it shows the
  answer and whether it would alert, without sending or saving anything.
- `/start` also sends a reply keyboard (first word of up to 10 active answers, two per row). A tap sends that word as a
  normal message, so it needs no extra webhook setting. A test checks each button finds its own answer. Up to 40 words
  per answer. `POST /api/support/bot/starter` matches an existing answer by its first word and only appends missing
  words (Khmer ones live in `helperbot.starter.ts`).
- AI fallback (`server/src/lib/ai.ts`, `aiAnswer` in the service): only when no keyword matches and `AI_API_KEY` is set.
  `AI_PROVIDER` is `gemini` (default, `AI_MODEL` default `gemini-3.5-flash-lite`; Google retires models, so a 404 in the logs usually means set a current `AI_MODEL`) or `openai` (any OpenAI-compatible company
  with `AI_BASE_URL`). `AI_DAILY_LIMIT` (default 200) is counted in table `AiUsage` per Cambodia day. The prompt is the
  shop's own active answers plus Settings contact details, with rules (no promises, reply `HANDOFF` when unsure). The
  website and app chat instead answer any question, and reply `HANDOFF` only for problems. A `HANDOFF`, a failure or
  the limit all tell the owner. Keys go in Vercel env only, read in
  `config.ts`. New table `AiUsage`: run `prisma/neon-ai-update.sql` on Neon before merging.
- Website chat: `POST /api/shop/chat` (public, in `shop.chat.routes.ts`) takes `{ message, history }` (message up to
  500 letters, last 6 history lines) and returns `{ reply, handoff }`. `answerWebQuestion` in the helper bot service tries
  keywords, then the AI (so it shares `AI_DAILY_LIMIT`). `reply` is always set and `handoff` is always false (kept for
  installed apps); the owner gets a Telegram note when a person is needed. Limited to 30 per 15
  minutes per IP. The UI is `web/components/ChatBubble.jsx`. No database change.
- Limits: text only; 30 messages per chat per 15 minutes; private chats only.
- Admin API (Support permission): `GET /api/support/bot`, `POST /api/support/bot/connect`,
  `POST|PATCH|DELETE /api/support/bot/answers`.
- Database: table `BotAnswer`. Neon SQL: `prisma/neon-helperbot-update.sql` (run before merging).
