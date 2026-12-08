# Developer guide

Run `npm run verify` before pushing. CI runs the same command.

## How the code is organised

### API (`server/src`)

| Path | Holds |
| --- | --- |
| `app.ts` | Middleware and router registration |
| `index.ts` | Starts the server (skipped on Vercel) |
| `config.ts` | Environment variables and runtime settings |
| `lib/` | Shared helpers: errors, route wrapper, validation, sessions, stock |
| `middleware/` | Authentication, module permissions, error handling |
| `modules/<name>/` | One feature |

Inside a module:

- `<name>.routes.ts` — HTTP only: read the request, call the service, send the response.
- `<name>.schema.ts` — validators. They return the cleaned input or an error message string.
- `<name>.service.ts` — business rules and database work. Add one when a route needs more than a
  single Prisma call.

### Frontend (`src`)

| Path | Holds |
| --- | --- |
| `App.jsx` / `Workspace.jsx` | Sign-in gate / signed-in shell that connects the features |
| `features/<name>/` | Page, dialogs, tables and the `use<Name>` hook for one screen |
| `components/` | UI used by more than one feature |
| `hooks/` | `useResource` (load data), `useSubmit` (save a form), `useForm` (form state) |
| `api/index.js` | Every endpoint the UI calls |
| `config/`, `constants/`, `utils/` | Navigation and permissions, display labels, pure helpers |
| `styles/` | CSS by area. Import order in `styles/index.css` matters |

## Conventions

- **API errors:** `throw new HttpError(status, message)` inside a `route(...)` handler. Do not write
  `try/catch` just to send an error response.
- **Validation:** use `valid(parseThing(request.body))`; reuse the checks in `lib/validation.ts`.
- **Imports on the server** end in `.js`, even for `.ts` files (Node ES modules).
- **Data in the UI:** a feature hook owns the data and its actions; page components only display it.
- **Reuse first:** check `components/` (`Modal`, `DataState`, `StatCard`, `SearchField`, …) before
  writing new markup. Move something there once a second feature needs it.
- **Status text:** add labels to `constants/labels.js` rather than writing conditionals in JSX.
- **Formatting** is decided by Prettier; do not hand-align.

## Adding a module (example: suppliers)

1. Add the model to **both** `prisma/schema.prisma` and `prisma/schema.postgresql.prisma`, then run
   `npm run db:push`.
2. Create `server/src/modules/suppliers/` with `suppliers.schema.ts` and `suppliers.routes.ts`.
3. Register the router in `server/src/app.ts`, below the authentication line.
4. To give it its own permission, add it to `constants/access.ts` and `src/constants/access.js`,
   and map the URL prefix in `middleware/auth.ts`. **A prefix missing from that map is open to every
   signed-in user.**
5. Add the endpoints to `src/api/index.js`.
6. Create `src/features/suppliers/` with a `useSuppliers` hook and a `SuppliersPage`.
7. Add the screen to `src/config/modules.js`, then to `loaders` and `screens` in `Workspace.jsx`.
8. Add tests under `tests/`.
