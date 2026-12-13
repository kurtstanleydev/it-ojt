# GEMINI.md — IT OJT Documentation Workspace (`it-ojt`)

> Architectural source of truth for data contracts, RLS security, media storage, timezone math, performance, design tokens, and engineering standards. Keep this file under **24,000 bytes** so the full contract stays loaded without truncation.

---

## 1. Project Overview & Core Modules

**Purpose:** A private, mobile-first Next.js web app hosted on **Vercel (`sin1`)** with a free **Netlify** mirror for IT OJT teammates to log daily hours, document shift work with photos, share casual team updates, and generate supervisor/school reports.

- **Single Private Workspace:** Invite-code-gated accounts (Email/Password + Forgot/Reset Password + Google OAuth). First onboarded user becomes `admin`. No multi-tenant switching.
- **Per-Intern Logs & Shared Gallery (`/` & `/day/[date]`):** Daily shift logs (`time_in`, `time_out`, `break_minutes`, `rendered_hours`, `summary`), configurable `ojt_start_date` and `required_hours`, live cumulative progress indicator, `My Docs` / `All Team` scope toggle, teammate & tag filters, cross-date search, 4-level Timeline (**Month -> Week -> Day -> Hour-of-Day**), **Folders** view, and bulk photo edit/delete.
- **Admin Approval Gate (`/review`):** Non-admin official photo uploads enter `status = 'pending'` until approved by an admin (admins auto-approve). Only `approved` photos appear in `All Team`, Reports, and public Share Links. Uploaders always see their own `pending` / `rejected` photos with rejection notes and 1-tap resubmit.
- **Casual Team Feed (`/feed`):** Desktop 2-column social wall (`feed_posts`, `feed_post_media`, `feed_reactions`, `feed_comments`) with multi-photo posts (up to 8 WebP), privacy levels (`team`, `admins`, `only_me` enforced in RLS), custom `Asia/Manila` timestamps, editing, pinning, unreacting, and inline comment editing—strictly isolated from official OJT docs, reports, and share links.
- **Batch Upload (`/upload`):** Drag-and-drop / mobile picker with bounded concurrency (`3`), client-side EXIF extraction + WebP compression, preset task tags, and batch tagging.
- **Reports & Sharing (`/reports`, `/share/[token]`):** Printable `@media print` Weekly, Monthly, and Full/Custom-Range DTR + Photo Appendix, RFC-4180 Excel-safe CSV DTR export, client-side store-only ZIP photo downloads (`fflate`), and revocable SHA-256 read-only supervisor Share Links.
- **Profiles, Directory, Settings & Live Notifications (`/settings`, `/profile/[id]`):** Editable profile (`full_name`, `headline`, `bio`, OJT target/start date, square-cropped WebP avatar), cross-device synced `ui_preferences` (theme, sidebar state, timeline defaults, notification read cursor), live derived Notification Bell (`GET /api/notifications`), Team Directory, member profile pages, and Admin Workspace/Storage/Member controls.
- **Standalone PWA:** App manifest, generated static PNG icons (`/apple-icon`, `/pwa-icon/*`), and Next.js 16 error/404 boundaries.

---

## 2. Tech Stack & Domain Layout

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (`16.5.1`, App Router, React 19, TS strict) | `src/proxy.ts` request proxy, Server Components, streaming `loading.tsx`, Route Handlers |
| **Styling & Theme** | Tailwind CSS v4, shadcn/ui, `lucide-react`, `next-themes` | Swiss utility tokens, light-first + dark mode, 5 `[data-accent]` presets |
| **Auth & DB** | Supabase (`@supabase/ssr`, PostgreSQL + RLS, ES256 JWKS) | Zero-recursion RLS, local `getClaims()` verification, additive SQL migrations |
| **Storage & Media** | Private Supabase Storage (`ojt-photos`), `exifr`, Canvas WebP, `fflate` | Direct browser uploads, 5 MB / `image/webp` cap, zero serverless binary proxying |
| **Validation & Tests** | `zod`, `server-only`, `vitest` (v5) | Runtime schema validation, compile-time secret isolation, core domain unit tests |
| **Hosting & Cron** | Vercel (`sin1`) + Vercel Cron + Netlify mirror (`netlify.toml`) | Colocated with Supabase `ap-southeast-1` (~2 ms RTT), daily orphan sweep |

**Domain Structure** (keep Route Handlers `< 60` lines delegating to `src/lib/`; keep UI components `< 500` lines):
- `src/proxy.ts` — Next.js 16 request proxy (session refresh, route guards, PWA & recovery bypasses).
- `src/app/(auth)/`, `src/app/auth/callback/` — `/login`, `/signup`, `/onboarding`, `/forgot-password`, `/reset-password`, PKCE + recovery callback.
- `src/app/(workspace)/` — Authenticated shell (`layout.tsx` + route `loading.tsx` skeletons): `/`, `/day/[date]`, `/feed`, `/upload`, `/review`, `/reports`, `/settings`, `/profile/[id]`.
- `src/app/share/[token]/` — Public SSR supervisor view (no `anon` DB policies).
- `src/app/api/` — Slim Route Handlers (`auth/*`, `daily-logs`, `uploads/presign`, `photos/*`, `media/sign`, `feed/*`, `notifications`, `profile/*`, `share-links/*`, `workspace/*`, `cron/cleanup-orphans`).
- `src/components/` — Grouped by domain (`ui`, `layout`, `auth`, `timeline`, `daily-log`, `upload`, `feed`, `review`, `profile`, `settings`, `share`, `export`).
- `src/lib/` — Domain services & pure utilities (`env`, `auth`, `supabase`, `r2` [targets Supabase Storage `ojt-photos`], `photos`, `feed`, `notifications`, `preferences`, `profile`, `timeline`, `reports`, `share`, `workspace`, `time`, `media`, `validators`).
- `supabase/migrations/` — Additive, timestamped SQL migrations only.

---

## 3. Database Schema & RLS Contract (Supabase PostgreSQL)

All schema changes must be **additive** migrations under `supabase/migrations/`. Never run destructive wipes (`db:wipe`, `DROP TABLE` on live data).

### Core Tables
1. **`profiles`:** `id` (PK -> `auth.users`), `full_name`, `avatar_url`, `headline` (`<= 80`), `bio` (`<= 300`), `role` (`'admin' | 'member'`), `ojt_start_date`, `required_hours` (`> 0`, default `486`), `ui_preferences jsonb` (object), `created_at`.
   - **Invite Gate Invariant:** Never auto-create `profiles` via an `auth.users` trigger. Both Email/Password and Google OAuth users stay without a `profiles` row until `POST /api/auth/verify-invite` validates the invite code and inserts it; signed-in users without a `profiles` row redirect to `/onboarding`.
2. **`workspace_settings`** (singleton `id = 1`): `workspace_name`, `invite_code_hash` (`scrypt`) + `invite_code_ciphertext`/`invite_code_hint`/`invite_code_updated_at`/`invite_code_updated_by` (all `invite_code_*` columns strictly revoked from `authenticated`/`anon`), `timezone` (`'Asia/Manila'`), `default_required_hours`, `default_break_minutes` (`0..480`), `preset_tags text[]`, `organization_name`, `supervisor_name`, `accent_preset` (`cobalt|slate|emerald|amber|violet`), `updated_at`.
3. **`daily_logs`:** `id`, `user_id`, `log_date` (`Asia/Manila`), `time_in`, `time_out`, `break_minutes` (`0..480`), `rendered_hours` (`0..24`), `summary`, `unique (user_id, log_date)`.
4. **`photos`:** `id`, `user_id`, `r2_key` (unique), `thumb_r2_key` (unique), `captured_at` (UTC `timestamptz`), `log_date` (`Asia/Manila`, joins `daily_logs` naturally via `(user_id, log_date)`—no redundant `daily_log_id` FK), `captured_hour` (`0..23`), `caption`, `tags text[]`, `width`, `height`, `size_bytes` (`<= 5 MB`), `mime_type` (`'image/webp'`), `status` (`'pending' | 'approved' | 'rejected'`), `reviewed_by`, `reviewed_at`, `rejection_reason`, `created_at`.
5. **`share_links`:** `id`, `token_hash` (unique SHA-256 hex of >= 32-char token; plaintext shown once on creation), `created_by`, `label`, `scope_type` (`'intern' | 'team'`), `target_user_id`, `date_from`, `date_to`, `expires_at`, `revoked_at`, `created_at`.
6. **Team Feed (`feed_posts`, `feed_post_media`, `feed_reactions`, `feed_comments`):** Strictly decoupled from official docs/reports; post visibility (`'team' | 'admins' | 'only_me'`) enforced directly in Postgres RLS.

### Indexing, RLS & Rollout Rules
- **Indexes:** `daily_logs(user_id, log_date desc)`, `photos(log_date desc, captured_hour asc)`, `photos(user_id, log_date desc, captured_hour asc)`, `photos using gin(tags)`, `share_links(created_by)`, `share_links(target_user_id)`.
- **Zero-Recursion RLS on Every Table:** Use unexposed `private.is_workspace_member()` and `private.is_workspace_admin()` (`SECURITY DEFINER`, `SET search_path = ''`, reading `(select auth.uid())`). Zero `anon` table grants or policies anywhere.
- **`profiles` Privilege Hardening:** Members update only their own row and **must never modify `role`**. Enforced via column-level `GRANT UPDATE (full_name, avatar_url, headline, bio, ojt_start_date, required_hours, ui_preferences)` plus a `BEFORE UPDATE` trigger blocking `role` edits outside `service_role`. Admin role updates/removals go through `/api/workspace/members/[id]` with last-admin protection.
- **Ownership & Immutability:** `daily_logs` mutations restricted to `auth.uid() = user_id`. `photos` inserts validate `interns/{uid}/%` key prefix server-side and in RLS; a `BEFORE UPDATE` trigger keeps `r2_key`/`thumb_r2_key` immutable.
- **Zero-Downtime Schema Rollouts:** Whenever adding new columns to live tables, server queries and API handlers must fail soft on PostgreSQL `42703` (undefined column) until migrations apply, preventing hard render crashes during deploy windows.

---

## 4. Storage & Direct Browser Media Pipeline

- **Private Bucket Only (`ojt-photos`):** `public = false`, bucket-enforced `5 MB` cap and `image/webp` MIME restriction. Every read uses short-lived server-signed URLs.
- **Deterministic Server-Generated Keys** (never trust client keys):
  - Official docs: `interns/{user_id}/{YYYY-MM}/{YYYY-MM-DD}/{photo_uuid}[_thumb].webp`
  - Feed media: `feed/{user_id}/{YYYY-MM}/{media_uuid}[_thumb].webp`
  - Custom avatars: `avatars/{user_id}/{avatar_uuid}.webp` (256x256 square-cropped WebP; Google OAuth `https://` URLs pass through `resolveAvatarUrl` untouched).
- **Direct Upload Pipeline:**
  1. Dynamically import `exifr` (`reviveValues: false`); honor `OffsetTimeOriginal` if present, otherwise interpret naive EXIF wall-clock time as **`Asia/Manila` (`+08:00`)**. Fallback chain: `?date` query -> file `lastModified` -> now. Reject browser-undecodable `.heic`/`.heif` cleanly with `UnsupportedImageFormatError` (never hang the batch).
  2. Compress in-browser to WebP (`1920px` @ `0.82` full with auto-retry if > 5 MB; `480px` @ `0.75` thumb).
  3. Server presigns via `createSignedUploadUrl` (`POST /api/uploads/presign`, `/api/feed/presign`, `/api/profile/avatar/presign`), browser uploads directly via `uploadToSignedUrl` (concurrency `3`), then commits metadata server-side (deleting uploaded objects immediately if DB insert fails).
- **Batched Cached Signed Reads (`presignPhotoReadBatch` & `POST /api/media/sign`):** Chunk `createSignedUrls` (`3600s` TTL) by `100` keys in parallel with a warm in-memory LRU cache (`30 min` TTL) and bounded timeout guards so storage latency never stalls SSR. For `/share/[token]`, verify active SHA-256 `token_hash` and confirm every requested photo ID lies within link scope/date bounds before signing.
- **Delete Ordering & Daily Orphan Sweep:** Always delete the Postgres row first (revoking visibility immediately), then remove Storage objects and evict cache entries. `/api/cron/cleanup-orphans` (daily `0 3 * * *` UTC, constant-time `CRON_SECRET` auth) sweeps unreferenced `interns/`, `feed/`, and `avatars/` objects older than 24 h (also keeping free-tier Supabase active).

---

## 5. Timezone, Calendar & OJT Progress Rules

- **Single Source of Timezone Truth (`src/lib/time/`):** Serverless runs in UTC—never use naive `toISOString().slice(0, 10)` or `getHours()`. Store UTC `timestamptz` (`captured_at`) and compute `log_date` (`YYYY-MM-DD`) and `captured_hour` (`0..23`) explicitly in `Asia/Manila` (`UTC+08:00`).
- **ISO Weeks & `OJT Week #`:** Weeks run **Monday–Sunday**. Formula: `Math.floor(calendarDaysBetween(mondayOf(ojt_start_date), mondayOf(targetDate)) / 7) + 1`; dates before `ojt_start_date` display `Pre-OJT` (never `Week 0` or negative).
- **Cross-Month Boundaries:** Month View and Monthly Reports strictly include dates whose `log_date` falls inside that calendar month (preventing DTR double-counting); Week View and Weekly Exports always span the full Mon–Sun ISO week.
- **Rendered Hours:** Auto-suggest `Math.max(0, ((time_out - time_in) - break_minutes) / 60)` in `DailyLogForm` unless the intern manually overrides it (preserving saved overrides on load with 1-tap `Recalculate`). `remaining_hours = Math.max(0, required_hours - SUM(rendered_hours))`.

---

## 6. Performance, Resource Efficiency & Anti-Over-Engineering

Every change must minimize **CPU, GPU, RAM, storage, network bandwidth, and LOC** with zero unnecessary tradeoffs or speculative abstractions:

- **Minimum LOC & Anti-Over-Engineering:** Implement the smallest, direct solution that meets the requirement—no wrapper layers, premature factories, duplicate helpers, dead exports, or extra dependencies when native platform/Web APIs (`<dialog>`, `Intl`, `fetch`, CSS, `useSyncExternalStore`) suffice.
- **Region Colocation & Zero-Waterfall SSR:**
  - Pin Vercel Functions to Singapore (`"regions": ["sin1"]`) alongside Supabase (`ap-southeast-1`), with `netlify.toml` for the Singapore mirror.
  - Verify sessions locally via `supabase.auth.getClaims()` (`< 1 ms` JWKS) in `src/lib/supabase/proxy.ts` and `src/lib/auth/session.ts`; reserve `getUser()` for auth mutations (`/api/auth/verify-invite`, `/auth/callback`).
  - Deduplicate per-request DB loaders with `React.cache()`, select only needed columns, parallelize independent queries with `Promise.all`, and cache low-churn reads (`getPublicWorkspaceSettings()` 60s w/ `2.5s` timeout; `getWorkspaceStorageUsage()` 5m, invalidated on writes).
- **Minimal Bandwidth, Egress & Storage:**
  - **Zero dead JS leaks:** Never import `zod` into client components (keep shared constants in zero-dep files); lazy-load `@supabase/supabase-js`, `exifr`, `fflate`, `@jsquash/webp`, and non-critical overlays via dynamic `import()`.
  - **Thumbnail-first & lazy full-res:** SSR/grids sign and render `480px` thumbnails (`loading="lazy"` below fold); lazy-sign `1920px` `fullUrl` via `POST /api/media/sign` (`source: "photos" | "feed"`) only on lightbox open; preload at most `index + 1` and skip preloading when `Save-Data` / `2g` is active.
  - **Aggressive safe caching:** Upload immutable UUID objects with `cacheControl: "31536000"`; `public/sw.js` caches `ojt-photos` `.webp` bytes by stable path (stripping `?token=`, capped at `300` entries, purged on sign-out, never caching `ojt-docs`); serve responsive `srcSet` for large static imagery; use weak `ETag`/`304 Not Modified` and visibility-gated polling (`3–5m`) on background endpoints.
  - Keep `experimental.staleTimes` (`dynamic: 30`, `static: 180`), `optimizePackageImports: ["lucide-react"]`, per-route `loading.tsx` skeletons, and direct browser uploads/ZIP assembly (zero serverless binary proxying).
- **CPU, GPU & RAM Hygiene:**
  - **GPU/CPU:** Animate only compositor properties (`transform`, `opacity`)—never animate `box-shadow`, `top`/`left`, or full-viewport `backdrop-filter`; rAF-throttle observers; avoid per-scroll DOM queries/reflows; render `null` when overlays/dialogs are idle.
  - **RAM:** Serialize heavy image decode/canvas compression, release bitmaps + zero canvas dimensions (`width = height = 0`) + `URL.revokeObjectURL` in `finally`, stream ZIPs via `ZipPassThrough`, and cap all in-memory/SW caches.
- **Next.js 16 & React 19 Hygiene:**
  - Use Next.js 16 `{ error: unknown; retry: () => void }` in `error.tsx`/`global-error.tsx`; keep `not-found.tsx` as a pure Server Component.
  - Ensure `src/proxy.ts` and `src/lib/supabase/proxy.ts` bypass public PWA endpoints (`/manifest.webmanifest`, `/apple-icon`, `/pwa-icon/*`) and allow authenticated `/reset-password` recovery sessions.
  - Avoid `setState` inside `useEffect` (`react-hooks/set-state-in-effect`); prefer `useSyncExternalStore` for browser storage or keyed derived state `{ value, forKey }`.
  - Omit deprecated directives (e.g., `interest-cohort=()`) from `Permissions-Policy`.

---

## 7. Security & Environment Variables

```env
# Public (browser-safe)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_APP_URL=

# Server-only (NEVER prefix with NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_STORAGE_BUCKET=ojt-photos
CRON_SECRET=
WORKSPACE_INVITE_BOOTSTRAP_CODE=
```

- Never commit `.env*` files or hardcode/echo secrets or tokens.
- Enforce `import "server-only";` at the top of every server-only module (`supabase/admin`, `auth/session|invite|onboarding-service`, `workspace/*`, `share/share-service`, `photos/*`, `feed/*-queries|*-service`, `notifications/notification-service`, `profile/profile-queries`, `timeline/*queries`, `reports/queries`, `r2/*`).
- Never trust `getSession()` alone on the server; validate invite codes (`scrypt` + `timingSafeEqual`) and `CRON_SECRET` via constant-time checks.

---

## 8. UI/UX, Design System & Mobile Craft

**Direction:** Quiet Swiss utility (Linear / Things inspired), mobile-first, light-first with synced dark mode and 5 admin-selectable `[data-accent]` palettes (`cobalt`, `slate`, `emerald`, `amber`, `violet`). Hierarchy comes from typography, spacing, and crisp 1px hairlines—not drop shadows or decorative fluff. Photos are the primary visual artifact.

### Surface & Color Tokens (`src/app/globals.css`)
| Token | Light (Default) | Dark | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-sidebar` | `#FAFAFA` | `#0B0B0D` | Flush collapsible desktop sidebar rail (`220px` <-> `56px`) |
| `--bg-canvas` | `#FFFFFF` | `#0F0F11` | Primary workspace canvas |
| `--bg-surface` | `#FFFFFF` | `#151518` | Popovers, menus, dialogs, lightboxes |
| `--bg-input` | `#FFFFFF` | `#111114` | Inputs and selects |
| `--bg-subtle` | `#F4F4F5` | `#1C1C20` | Hover/active fills, skeletons |
| `--border-hairline` | `#E4E4E7` | `#26262B` | 1px architectural dividers |
| `--ink-primary` / `--ink-muted` | `#111113` / `#6E6E77` | `#F4F4F5` / `#8F8F99` | Primary and secondary copy |
| `--accent` / `--accent-soft` | Preset (`#2563EB` Cobalt) | Preset (`#3B82F6` Cobalt) | Primary CTAs, focus rings, progress fill, active markers |
| `--status-success` / `--status-danger` | `#15803D` / `#DC2626` | `#22C55E` / `#F87171` | Completion and destructive/error states |

### Layout, Interaction & Anti-Slop Principles
- **Typography & Radii:** `Plus Jakarta Sans` (`-0.02em` headings), `JetBrains Mono` + `tabular-nums` for hours/dates/sizes/tokens, tight radii (`rounded-md`/`rounded-lg`), flat hairline elevation (`--shadow-popover` only on floating overlays).
- **Mobile-First Craft:** Maintain consistent persistent mobile chrome (glassmorphic top bar + floating bottom dock, `h-9`/`h-10` tap targets, pointer-gated hovers, `touch-action: manipulation`), avoid redundant page titles when mobile chrome already anchors context, place key filters/actions above heavy previews on mobile, keep all admin workflows reachable on mobile, and use full workspace width on desktop content views.
- **Overlay & Navigation Integrity:**
  - Portal any `position: fixed` popover/modal triggered inside `backdrop-filter` containers (such as glass headers) to `document.body` so the blur layer never clips or traps positioning.
  - Never hardcode a single static back link on shared detail routes reachable from multiple modules (e.g., `/profile/[id]`); pass allowlisted return sources or fall back to safe same-origin `router.back()`.
- **Zero Redundant Helper Copy (Self-Evident UI):** Never add explanatory subtitles, instructional paragraphs, form hints, or repetitive captions under headings, cards, or inputs unless genuinely required for a non-obvious or irreversible constraint. Let layout hierarchy, concise labels, status pills (`Active` / `Not set`), and recognizable icon buttons (`Eye`, `Copy`, `Share`, `RefreshCw` with `aria-label`/`title`) speak for themselves.
- **Snappy Motion & Clean Copy:** Prefer fast `120ms` color/border/opacity transitions, native `<dialog>` fades, and reduced-motion-safe view transitions—no decorative gradients, sparkles, emojis, or developer jargon (`R2 key`, `RLS`, `blob`) in user-facing UI.

---

## 9. Engineering Guardrails, Verification & Auto-Ship Workflow

- **Modularity & Strict Typing:** Keep components `< 500` lines, Route Handlers `< 60` lines, strict TypeScript (`noImplicitAny`, `noUncheckedIndexedAccess`, zero unchecked `any`), Zod validation on all API inputs, and Vitest coverage for core `src/lib/` logic.
- **Verification Gate (Windows PowerShell 5.1 — use `;` and `$LASTEXITCODE`, never `&&`):**
  ```powershell
  rtk err npm run typecheck; if ($LASTEXITCODE -eq 0) { rtk err npm run test }; if ($LASTEXITCODE -eq 0) { rtk err npm run lint }; if ($LASTEXITCODE -eq 0) { rtk err npm run build }
  ```
  Also confirm every file under `src/components/` stays `< 500` lines, every `src/app/api/**/route.ts` stays `<= 60` lines, and client chunks contain zero `zod` or eager `@supabase/supabase-js` leaks before shipping.
- **Project Release & Migration Autonomy (`it-ojt`):**
  - After all verification checks pass on completed `it-ojt` changes, **automatically** stage explicit files (`git add <paths>`), create clean logical conventional commits, and push to `origin/main` (triggering Vercel & Netlify deploys). Never run destructive git commands (`reset --hard`, `push --force`).
  - Whenever new additive SQL files exist under `supabase/migrations/`, **automatically** apply them live to Supabase project `hrlwzbclsheotdkihalj` via the Management API (`POST https://api.supabase.com/v1/projects/hrlwzbclsheotdkihalj/database/query`): acquire the personal access token securely via `request_secret` (`delivery: "file"`), send UTF-8 encoded JSON (`[System.IO.File]::ReadAllText(...)` -> `ConvertTo-Json -Compress` -> `UTF8.GetBytes(...)`), and run a post-migration verification query confirming new columns/constraints, `authenticated` `UPDATE` grants on `profiles` excluding `role`, `tables_without_rls = 0`, and `anon_table_grants = 0`.
