# PennyPal

Primary developer guide. `CLAUDE.md` covers cross-file architecture that isn't obvious from any single file.

## Stack

Svelte 5 + SvelteKit 2 + Vite · Postgres via Drizzle ORM (`postgres` driver) · Tailwind 4 + bits-ui / shadcn-svelte · Valibot validation · Argon2 + OAuth (arctic) auth · `runed` for client state.

## Commands

```bash
pnpm dev          # Vite dev server
pnpm build        # Production build
pnpm check        # svelte-kit sync + svelte-check — run before committing
pnpm lint         # prettier --check . && eslint .
pnpm format       # prettier --write .

pnpm db:start     # Postgres on :5432 (Docker); required for any db: command
pnpm db:push      # Push schema straight to the DB (dev)
pnpm db:generate  # Generate a migration into drizzle/
pnpm db:migrate   # Apply migrations
pnpm db:studio    # Drizzle Studio
pnpm db:seed      # Seed sample data
```

No test runner is configured — `pnpm check` is the only static verification. `DATABASE_URL` must be set (see `.env.example`) for both runtime and `drizzle-kit`.

## Key paths

| Area             | Path                                                                          |
| ---------------- | ----------------------------------------------------------------------------- |
| Schema           | `src/lib/server/db/schema/` — one file per table, re-exported from `index.ts` |
| DB client        | `src/lib/server/db/index.ts`                                                  |
| Query helpers    | `src/lib/server/db/modules/`                                                  |
| Remote functions | `src/lib/remote/*.remote.ts` — all server data flow goes through these        |
| Auth             | `src/lib/server/auth.ts`, `src/lib/server/oauth.ts`, `src/hooks.server.ts`    |
| Shared schemas   | `src/lib/schemas/`                                                            |
| Recurring rules  | `src/lib/recurrence.ts` (pure), `src/lib/server/recurring.ts` (DB)            |
| Routes           | `src/routes/` — `payments/`, `tags/`, `recurring/`, `account/`, `(auth)/`     |
| UI components    | `src/lib/components/ui/` (shadcn-svelte), `src/lib/components/pp/` (app)      |
| Migrations       | `drizzle/`                                                                    |

## Schema conventions

- JS identifiers are singular (`payment`, `tag`, `user`); Postgres table names are PascalCase (`Payment`, `Tag`, `User`).
- Join tables are `_TableToTable` with columns `A` / `B` — a Prisma holdover. Preserve it.
- Spread the shared `timestamps` helper into new tables rather than redefining `createdAt` / `updatedAt`.
- Every user-owned table carries a `userId` FK and a matching relation in `usersRelations`.

## Style

- Prettier: tabs, no semicolons, single quotes, `trailingComma: none`, 120 print width.
- ESLint: `no-undef` off (TypeScript handles it), `no-unused-vars` warn.
- Svelte 5 runes throughout. Use the **svelte-code-writer** skill when creating or editing `.svelte` / `.svelte.ts` files.

## Config quirks

- `svelte.config.js` enables two load-bearing experimental flags — `kit.experimental.remoteFunctions` and `compilerOptions.experimental.async`. Removing either breaks large parts of the app.
- Tailwind 4 is wired via `@tailwindcss/vite`; the entrypoint is `src/routes/layout.css` and there is no `tailwind.config.js`.
- The Vite inspector is bound to `alt-x`.
