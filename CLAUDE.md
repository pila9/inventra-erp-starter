# Instructions for AI coding tools

Read first: `docs/DEVELOPER-GUIDE.md` (structure, config, database, deploy) and `docs/BUSINESS-GUIDE.md` (what the
product does). Coding rules are in `CONTRIBUTING.md`.

## Rules

- Run `npm run format` then `npm run verify` before saying work is done. Fix failures; do not skip them.
- Two websites live here: admin (`/admin`, `src/Workspace.jsx`, Vite) and shop (`/shop`, Next.js in `web/`). The
  shop has real paths (`/shop/p/12`); old `#hash` links are turned into them in `web/lib/routes.js`. Dev ports and
  forwarding are in `web/next.config.js` and `vite.config.js`, live ones in `vercel.json`: change them together.
- Database changes: edit **both** `prisma/schema.prisma` and `prisma/schema.postgresql.prisma`. Vercel does
  **not** change the live Neon database. Prepare idempotent SQL and ask the owner before running it on
  production (guide section 10).
- New protected API route: add its URL prefix to `server/src/middleware/auth.ts`, and a sentence rule in
  `server/src/modules/activity/activity.describe.ts`.
- Environment variables are read only in `server/src/config.ts` (the shop in `web/` reads only ports and addresses, no secrets). Never put secrets in `VITE_` variables.
- Never print, log, commit or paste secrets (`.env`, API keys, passwords, one-time codes). If one is seen, say so
  and suggest rotating it.
- Do not merge to `main` or change production data or settings without the owner's clear yes: merging `main`
  deploys the live shop.
- The owner is not very technical: explain in plain, short English and do the work for them where possible.
- The customer phone app is Flutter in `app/` (guide section 15). After app changes run `cd app && flutter analyze && flutter test`.
  It uses the live shop unless you pass `--dart-define=API_URL=...`: never place test orders on the live shop.
