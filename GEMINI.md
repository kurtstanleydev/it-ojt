# GEMINI.md — IT OJT Documentation Workspace (`it-ojt`)

> Core invariants only (`< 24,000` bytes; target `~7 KB`). Load domain references on demand:
> - `/world` 3D engine, tiers & multiplayer -> `docs/world-invariants.md` + `docs/world-map.md` (auto-generated via `npm run map`)
> - DB schema, RLS, storage & live SQL rollout -> `docs/schema-reference.md`

## 1. Stack, Modules & Boundaries

Private, mobile-first Next.js workspace on **Vercel (`sin1`)** + **Netlify** mirror for IT OJT teammates: shift logs (`/` & `/day/[date]`), photo approval gate (`/review`), isolated team feed (`/feed`), direct batch upload (`/upload`), DTR/ZIP/PDF reports & revocable share links (`/reports`, `/share/[token]`), profiles/PWA (`/settings`, `/profile/[id]`, `/offline`), and lazy 3D PH Island (`/world`).

- **Stack:** Next.js `16.5.1` (App Router, React 19, TS strict), Tailwind v4 + shadcn/ui + `lucide-react`, Supabase (`@supabase/ssr`, PostgreSQL + RLS, ES256 JWKS), private Supabase Storage (`ojt-photos`, `ojt-docs`), `three ^0.187.0`, `zod`, `server-only`, `vitest 5.1.2`.
- **Hard Size Caps:** `src/app/api/**/route.ts` `<= 60` LOC -> delegate to `src/lib/`; `src/components/**` & non-test `src/lib/**` `< 500` LOC (pre-split before editing files `>= 465` LOC; check `[!495L]` flags in `docs/world-map.md`).
- **Route Layout:** `src/proxy.ts` (session refresh, guards, PWA & authed `/reset-password` bypasses), `(auth)` + `auth/callback`, `(workspace)`, `share/[token]` (zero `anon` DB policies), `offline/`, `api/*`, `components/`, `lib/` (`r2` = Supabase Storage), `supabase/migrations/`.

## 2. Security, DB & Timezone Invariants

- **Database & RLS (`docs/schema-reference.md`):** Additive SQL only (never `db:wipe` or `DROP TABLE`). Zero-recursion RLS via `private.is_workspace_member()` / `private.is_workspace_admin()`; zero `anon` table grants/policies. Invite gate via `POST /api/auth/verify-invite` (never auto-create `profiles` on `auth.users` trigger); `profiles.role` immutable to non-`service_role`; fail soft on PG `42703`.
- **Storage & Media:** Private buckets only (`5 MB` WebP `ojt-photos`, `10 MB` PDF `ojt-docs`), direct browser signed uploads (concurrency `3`), short-lived signed reads (`3600s` TTL), delete DB row before Storage & cache.
- **Timezone (`src/lib/time/`):** Serverless runs UTC — never naive `toISOString().slice(0, 10)` or `getHours()`. Store UTC `captured_at`; derive `log_date` & `captured_hour` in **`Asia/Manila` (`UTC+08:00`)**. ISO weeks Mon–Sun (`OJT Week #` from `ojt_start_date`, pre-start = `Pre-OJT`). Preserve manual `rendered_hours` overrides with 1-tap `Recalculate`.
- **Secrets & Boundaries:** Never commit `.env*` or prefix server secrets (`SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `WORKSPACE_INVITE_BOOTSTRAP_CODE`) with `NEXT_PUBLIC_`. Never trust `getSession()` alone on server (`getClaims()` locally; `getUser()` for auth mutations). Constant-time `scrypt`/`CRON_SECRET` checks, `check_rate_limit()`, and `import "server-only";` in all server-only `src/lib/` modules (enforced by `npm run audit`).

## 3. Performance, Next.js 16 & UI/UX Standards

- **Web & Egress:** Vercel `sin1` + `ap-southeast-1` DB. Zero `zod` or eager `@supabase/supabase-js` in client chunks; dynamic-import `three`, `exifr`, `fflate`, `@jsquash/webp`, heavy overlays. Thumb-first SSR (`480px`), lazy-sign `1920px` on lightbox open. `React.cache()`, `Promise.all`, narrow selects, `public/sw.js` caches `ojt-photos` `.webp` only (never `ojt-docs`, purge on sign-out), cleanup canvases/blobs in `finally`.
- **Next.js 16 / React 19:** Error boundaries `{ error: unknown; retry: () => void }`; `not-found.tsx` Server Component; avoid `setState` in `useEffect`; omit deprecated `Permissions-Policy`.
- **Quiet Swiss Design Tokens (`globals.css`):** Light-first + dark + 5 `[data-accent]` presets (`cobalt`, `slate`, `emerald`, `amber`, `violet`). `Plus Jakarta Sans` headings (`-0.02em`), `JetBrains Mono` + `tabular-nums` for numbers/dates/tokens, 1px hairlines (`--border-hairline`), flat cards (`--shadow-popover` overlays only), `120ms` compositor transitions. Zero decorative gradients, emojis, filler captions, or dev jargon (`R2 key`, `RLS`, `blob`).
- **Capability-Gated Mobile/Landscape/PWA:** Gate desktop hover by `[@media(hover:hover)_and_(pointer:fine)]` and short viewports by `max-height: 520px/540px` (never width-only `md:`). Portal `position: fixed` popovers out of `backdrop-filter` containers to `document.body`; `h-9`/`h-10` tap targets; minimal active mini-game HUDs; preserve input & `.select-text` selection while blocking PWA chrome callouts.
- **Couple-Safe & Honest Verification:** Update coupled layers in one pass (`3D mesh <-> hitbox <-> station <-> test`; `SQL <-> RLS <-> Zod <-> API <-> UI`). Never ship UI/3D edits blind — run `npm run verify:visual` and inspect contact sheets (`0%` clipped whites, zero DOM overlaps/dup labels). Report exact deltas and state unbenchmarked limits (SwiftShader ≠ physical phone GPU FPS).

## 4. Fast Verification, Tooling & Auto-Ship Workflow

- **Execution & Token Discipline:** Prefer surgical localized diffs over full rewrites; for ambiguous multi-file layout/UI/architecture changes (never trivial 1–3 file fixes), align on a concrete before/after visual (`html_render`) or change table first. Subtract/consolidate clutter before adding new elements. Test structural invariants derived from single-source anchors rather than brittle hardcoded counts/coords. Run cheapest targeted checks first (`vitest <file>` -> `verify:fast` -> `verify:visual` -> `verify:ship`), and use a fresh thread or `/compact` per shipped epic.
- **Fast Iteration Gate (staggered `audit` + `tsc`, then scoped `eslint --concurrency=2` + related `vitest --maxWorkers=2`):**
  ```powershell
  npm run verify:fast
  ```
- **Visual WebGL2 + DOM HUD Verification (cached CSS, `--workers=1` default on SwiftShader or `--gpu` for D3D11 ANGLE, auto-assertions, contact sheets):**
  ```powershell
  npm run verify:visual -- --presets=quick   # or badm | kart | island | potato | all | zone:<id> [--workers=1] [--gpu]
  ```
- **Pre-Push Release Gate (reserve strictly for pre-commit / final verification — staggered full `audit` + `tsc` + `eslint` + `vitest` -> `next build` -> chunk leak audit):**
  ```powershell
  npm run map; if ($LASTEXITCODE -eq 0) { npm run verify:ship }
  ```
- **Auto-Ship (`it-ojt`):** After `verify:ship` (and `verify:visual` for UI/3D changes) passes, automatically stage explicit files (`git add -- <paths>`), create a clean conventional commit, and push to `origin/main` (triggers Vercel + Netlify; keep `netlify.toml` pinned to `NODE_VERSION = "22"` with no uninstalled `[[plugins]]`). Never run destructive git commands (`reset --hard`, `push --force`).
- **Live Migrations:** Apply new `supabase/migrations/*.sql` automatically via Supabase Management API per `docs/schema-reference.md`.
