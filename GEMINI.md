# GEMINI.md — IT OJT Documentation Workspace (`it-ojt`)

> Architectural source of truth for data contracts, RLS security, media storage, `/world` 3D engine, timezone math, performance, design tokens, and engineering standards. Keep under **24,000 bytes** so the full contract stays loaded without truncation.

---

## 1. Project Overview & Core Modules

**Purpose:** Private, mobile-first Next.js app hosted on **Vercel (`sin1`)** with a free **Netlify** mirror for IT OJT teammates to log daily hours, document shift work with photos & PDFs, share casual updates, hang out in a realtime 3D island, and generate supervisor/school reports.

- **Single Private Workspace:** Invite-code-gated (Email/Password + Reset + Google OAuth); first user becomes `admin`. No multi-tenant switching.
- **Per-Intern Logs & Shared Gallery (`/` & `/day/[date]`):** Daily shift logs (`time_in`, `time_out`, `break_minutes`, `rendered_hours`, `day_status`, `summary`), configurable `ojt_start_date`/`required_hours`, live progress bar, `My Docs`/`All Team` scope, teammate/tag filters, search, 4-level Timeline (**Month -> Week -> Day -> Hour**), **Folders**, and bulk photo edit/delete.
- **Admin Approval Gate (`/review`):** Non-admin official uploads start `status = 'pending'` (admins auto-approve). Only `approved` photos appear in `All Team`, Reports, and Share Links; uploaders see own `pending`/`rejected` items with notes and 1-tap resubmit.
- **Casual Team Feed (`/feed`):** 2-column social wall (`feed_posts`, `feed_post_media`, `feed_reactions`, `feed_comments` w/ replies), up to 8 WebP photos, RLS visibility (`team|admins|only_me`), `Asia/Manila` timestamps, editing, pinning, unreacting, and admin media pruning—isolated from official docs/reports/share links.
- **Batch Upload (`/upload`):** Drag-and-drop/mobile picker (concurrency `3`), client EXIF + WebP compression, preset tags, and batch tagging.
- **Reports, Weekly Reflections, PDF Vault & Sharing (`/reports`, `/share/[token]`):** Printable `@media print` Weekly/Monthly/Custom DTR + Photo Appendix + `weekly_reflections`, Excel-safe CSV DTR export, client store-only ZIP (`fflate`), private PDF Vault (`ojt_documents`/`ojt-docs`), and revocable SHA-256 read-only Share Links.
- **Interactive 3D OJT Island (`/world`):** Lazy Three.js (`^0.187.0`) multiplayer island (`150m × 100m`) w/ pre-boot GPU detection (`potato|eco|balanced|high`): OJT Studio (claimable desks, corkboard, standup, server room, pantry, mailbox, Playroom wing w/ **UNO** & **Tic-Tac-Toe**), 4 enterable shops (`Moby Gym` + Boxing Ring, `Seven Evelyn`, `Jabili`, `Starsbak`), `1v1–3v3` & Kuroko 1v1 Basketball, NPCs, **BAYAN** Jeepney, 5 PH motorcycles w/ drifting & audio synth, Petro-OJT, Drift Arena, and Biker Tambayan. All 4 mini-games open a pre-match setup picker before starting.
- **Profiles, Settings, Audit & PWA (`/settings`, `/profile/[id]`, `/offline`):** Editable profile + practicum fields (`school_name`, `program_section`, `student_id`, `adviser_name`), square WebP avatar, synced `ui_preferences`, Notification Bell (`GET /api/notifications`), walkthroughs, Admin controls, PWA manifest/icons, `/offline`, and Next.js 16 error/404 boundaries.

---

## 2. Tech Stack & Domain Layout

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (`16.5.1`, App Router, React 19, TS strict) | `src/proxy.ts` proxy, Server Components, streaming `loading.tsx`, Route Handlers |
| **Styling & 3D** | Tailwind CSS v4, shadcn/ui, `lucide-react`, `next-themes`, `three` (`^0.187.0`) | Swiss tokens, light/dark + 5 `[data-accent]` presets, lazy WebGL `/world` engine |
| **Auth & DB** | Supabase (`@supabase/ssr`, PostgreSQL + RLS, ES256 JWKS) | Zero-recursion RLS, local `getClaims()`, distributed rate limiting, additive SQL migrations |
| **Storage & Media** | Private Supabase Storage (`ojt-photos`, `ojt-docs`), `exifr`, Canvas WebP, `fflate` | Direct browser uploads, 5 MB WebP / 10 MB PDF caps, zero serverless binary proxying |
| **Validation & Tests** | `zod`, `server-only`, `vitest` (`5.1.2`) | Runtime schema validation, compile-time secret isolation, domain & `/world` unit tests |
| **Hosting & Cron** | Vercel (`sin1`) + Vercel Cron + Netlify mirror (`netlify.toml`) | Colocated with Supabase `ap-southeast-1` (~2 ms RTT), daily orphan sweep |

**Domain Structure** (keep Route Handlers `<= 60` LOC delegating to `src/lib/`; keep `src/components/` & non-test `src/lib/` files `< 500` LOC):
- `src/proxy.ts` — Next.js 16 request proxy (session refresh, route guards, PWA & recovery bypasses).
- `src/app/(auth)/`, `src/app/auth/callback/` — `/login`, `/signup`, `/onboarding`, `/forgot-password`, `/reset-password`, PKCE + recovery callback.
- `src/app/(workspace)/` — Authenticated shell (`layout.tsx` + `loading.tsx`): `/`, `/day/[date]`, `/feed`, `/upload`, `/review`, `/reports`, `/settings`, `/profile/[id]`, `/world`.
- `src/app/share/[token]/`, `src/app/offline/` — Public SSR supervisor view (zero `anon` DB policies) & offline PWA fallback.
- `src/app/api/` — Slim Route Handlers (`auth/*`, `daily-logs`, `weekly-reflections`, `uploads/presign`, `photos/*`, `documents/*`, `media/sign`, `feed/*`, `notifications`, `profile/*`, `share-links/*`, `workspace/*`, `cron/cleanup-orphans`).
- `src/components/` — Grouped by domain (`ui`, `layout`, `auth`, `timeline`, `daily-log`, `upload`, `feed`, `review`, `profile`, `settings`, `share`, `export`, `walkthrough`, `world`).
- `src/lib/` — Domain services & utilities (`api`, `env`, `auth`, `supabase`, `r2` [Supabase Storage `ojt-photos`/`ojt-docs`], `daily-log`, `photos`, `documents`, `feed`, `notifications`, `preferences`, `profile`, `timeline`, `reports`, `share`, `workspace`, `walkthrough`, `world`, `time`, `media`, `ui`, `validators`).
- `supabase/migrations/` — Additive, timestamped SQL migrations only.

---

## 3. Database Schema & RLS Contract (Supabase PostgreSQL)

All schema changes must be **additive** migrations under `supabase/migrations/`. Never run destructive wipes (`db:wipe`, `DROP TABLE` on live data).

### Core Tables & Service-Role RPCs
1. **`profiles`:** `id` (PK -> `auth.users`), `full_name`, `avatar_url`, `headline` (`<= 80`), `bio` (`<= 300`), `school_name` (`<= 120`), `program_section` (`<= 80`), `student_id` (`<= 40`), `adviser_name` (`<= 100`), `role` (`'admin' | 'member'`), `ojt_start_date`, `required_hours` (`> 0`, default `486`), `ui_preferences jsonb` (object), `created_at`.
   - **Invite Gate Invariant:** Never auto-create `profiles` via an `auth.users` trigger. Email/Password and Google OAuth users stay without a `profiles` row until `POST /api/auth/verify-invite` validates the invite code and inserts it; signed-in users without a `profiles` row redirect to `/onboarding`.
2. **`workspace_settings`** (singleton `id = 1`): `workspace_name`, `invite_code_hash` (`scrypt`) + `invite_code_ciphertext`/`invite_code_hint`/`invite_code_updated_at`/`invite_code_updated_by` (all `invite_code_*` revoked from `authenticated`/`anon`), `timezone` (`'Asia/Manila'`), `default_required_hours`, `default_break_minutes` (`0..480`), `preset_tags text[]`, `organization_name`, `supervisor_name`, `accent_preset` (`cobalt|slate|emerald|amber|violet`), `updated_at`.
3. **`daily_logs`:** `id`, `user_id`, `log_date` (`Asia/Manila`), `time_in`, `time_out`, `break_minutes` (`0..480`), `rendered_hours` (`0..24`), `day_status` (`regular|wfh|holiday|leave|absent|suspended`), `summary`, `unique (user_id, log_date)`.
4. **`weekly_reflections`:** `id`, `user_id`, `iso_week_start`, `key_learnings` (`<= 3000`), `challenges` (`<= 2000`), `next_steps` (`<= 2000`), `unique (user_id, iso_week_start)`; member-readable, own-row writable.
5. **`photos`:** `id`, `user_id`, `r2_key` (unique), `thumb_r2_key` (unique), `captured_at` (UTC `timestamptz`), `log_date` (`Asia/Manila`, joins `daily_logs` via `(user_id, log_date)`—no `daily_log_id` FK), `captured_hour` (`0..23`), `caption`, `tags text[]`, `width`, `height`, `size_bytes` (`<= 5 MB`), `mime_type` (`'image/webp'`), `status` (`'pending' | 'approved' | 'rejected'`), `reviewed_by`, `reviewed_at`, `rejection_reason`, `created_at`.
6. **`ojt_documents`:** `id`, `user_id`, `storage_key` (unique, `docs/{uid}/%`, immutable via trigger), `title` (`<= 120`), `category` (`dtr|certificate|endorsement|moa|evaluation|other`), `file_name`, `size_bytes` (`<= 10 MB`), `mime_type` (`'application/pdf'`), `created_at`; own-or-admin RLS.
7. **`share_links`:** `id`, `token_hash` (unique SHA-256 hex of >= 32-char token; plaintext shown once), `created_by`, `label`, `scope_type` (`'intern' | 'team'`), `target_user_id`, `date_from`, `date_to`, `expires_at`, `revoked_at`, `created_at`.
8. **Team Feed (`feed_posts`, `feed_post_media`, `feed_reactions`, `feed_comments`):** Decoupled from official docs/reports; post visibility (`'team' | 'admins' | 'only_me'`) enforced in RLS.
9. **`workspace_audit_logs` & Private Infra (`private.rate_limit_buckets`, RPCs):** Admin-only `SELECT` audit log; service-role-only `check_rate_limit()`, `clear_rate_limit()`, and `get_storage_usage_breakdown(p_photos_bucket, p_docs_bucket)`.

### Indexing, RLS & Rollout Rules
- **Indexes:** `daily_logs(user_id, log_date desc)`, `weekly_reflections(user_id, iso_week_start desc)`, `photos(log_date desc, captured_hour asc)`, `photos(user_id, log_date desc, captured_hour asc)`, `photos using gin(tags)`, `ojt_documents(user_id, created_at desc)`, `share_links(created_by)`, `share_links(target_user_id)`, `workspace_audit_logs(created_at desc)`.
- **Zero-Recursion RLS:** Every table uses unexposed `private.is_workspace_member()` / `private.is_workspace_admin()` (`SECURITY DEFINER`, `SET search_path = ''`, reading `(select auth.uid())`). Zero `anon` table grants or policies.
- **`profiles` Privilege Hardening:** Members update only their own row and **never `role`**. Enforced via column `GRANT UPDATE (full_name, avatar_url, headline, bio, school_name, program_section, student_id, adviser_name, ojt_start_date, required_hours, ui_preferences)` + `BEFORE UPDATE` trigger blocking `role` edits outside `service_role`. Admin role changes/removals go through `/api/workspace/members/[id]` with last-admin protection.
- **Ownership & Immutability:** `daily_logs`/`weekly_reflections` writes restricted to `auth.uid() = user_id`. `photos` (`interns/{uid}/%`) and `ojt_documents` (`docs/{uid}/%`) validate prefixes in RLS + keep keys immutable via `BEFORE UPDATE` triggers.
- **Zero-Downtime Rollouts:** Fail soft on PostgreSQL `42703` (undefined column) when adding columns to live tables until migrations apply.

---

## 4. Storage & Direct Browser Media Pipeline

- **Private Buckets Only (`ojt-photos` & `ojt-docs`):** Both `public = false`. `ojt-photos`: `5 MB` / `image/webp`; `ojt-docs`: `10 MB` / `application/pdf`. Every read uses short-lived server-signed URLs.
- **Deterministic Server-Generated Keys** (never trust client keys):
  - Official photos: `interns/{user_id}/{YYYY-MM}/{YYYY-MM-DD}/{photo_uuid}[_thumb].webp`
  - Feed media: `feed/{user_id}/{YYYY-MM}/{media_uuid}[_thumb].webp`
  - Custom avatars: `avatars/{user_id}/{avatar_uuid}.webp` (256x256 square WebP; Google OAuth `https://` URLs pass through `resolveAvatarUrl` untouched).
  - PDF documents: `docs/{user_id}/{doc_uuid}.pdf` (`ojt-docs`).
- **Direct Upload Pipeline:**
  1. Dynamically import `exifr` (`reviveValues: false`); honor `OffsetTimeOriginal`, else interpret naive EXIF wall-clock as **`Asia/Manila` (`+08:00`)**. Fallback: `?date` -> `lastModified` -> now. Reject undecodable `.heic`/`.heif` with `UnsupportedImageFormatError`.
  2. Compress photos in-browser to WebP (`1920px` @ `0.82` full w/ retry if > 5 MB; `480px` @ `0.75` thumb).
  3. Server presigns via `createSignedUploadUrl` (`POST /api/uploads/presign`, `/api/feed/presign`, `/api/profile/avatar/presign`, `/api/documents/presign`), browser uploads directly (concurrency `3`), then commits metadata server-side (deleting uploaded objects if DB insert fails).
- **Batched Cached Signed Reads (`presignPhotoReadBatch` & `POST /api/media/sign`):** Chunk `createSignedUrls` (`3600s` TTL) by `100` keys in parallel with warm LRU cache (`30 min` TTL) and timeout guards. For `/share/[token]`, verify active SHA-256 `token_hash` and confirm every requested photo ID lies within link scope/date bounds.
- **Delete Ordering, Feed Prune & Daily Orphan Sweep:** Delete Postgres row first, then remove Storage objects and evict caches. Admin `/api/workspace/storage/prune-feed` prunes old feed media (`30|60|90d`) with audit logs; `/api/cron/cleanup-orphans` (daily `0 3 * * *` UTC, constant-time `CRON_SECRET`) sweeps unreferenced objects > 24 h old.

---

## 5. Timezone, Calendar & OJT Progress Rules

- **Single Source of Timezone Truth (`src/lib/time/`):** Serverless runs in UTC—never use naive `toISOString().slice(0, 10)` or `getHours()`. Store UTC `timestamptz` (`captured_at`) and compute `log_date` (`YYYY-MM-DD`) and `captured_hour` (`0..23`) explicitly in `Asia/Manila` (`UTC+08:00`).
- **ISO Weeks & `OJT Week #`:** Monday–Sunday. Formula: `Math.floor(calendarDaysBetween(mondayOf(ojt_start_date), mondayOf(targetDate)) / 7) + 1`; dates before `ojt_start_date` show `Pre-OJT` (never `Week 0` or negative).
- **Cross-Month Boundaries:** Month View & Monthly Reports strictly include dates whose `log_date` falls in that calendar month; Week View & Weekly Exports span the full Mon–Sun ISO week.
- **Rendered Hours:** Auto-suggest `Math.max(0, ((time_out - time_in) - break_minutes) / 60)` in `DailyLogForm` unless manually overridden (preserve saved overrides with 1-tap `Recalculate`). `remaining_hours = Math.max(0, required_hours - SUM(rendered_hours))`.

---

## 6. Performance, Resource Efficiency, `/world` 3D & Anti-Over-Engineering

Minimize **CPU, GPU, RAM, storage, network bandwidth, and LOC** with zero speculative abstractions:

- **Minimum LOC & Anti-Over-Engineering:** Direct solutions—no wrappers, factories, dead exports, or extra deps when native Web APIs (`<dialog>`, `Intl`, `fetch`, CSS, `useSyncExternalStore`) suffice.
- **Region Colocation & Zero-Waterfall SSR:**
  - Pin Vercel Functions to Singapore (`"regions": ["sin1"]`) alongside Supabase (`ap-southeast-1`), with `netlify.toml` for Netlify.
  - Verify sessions locally via `supabase.auth.getClaims()` (`< 1 ms` JWKS) in `src/lib/supabase/proxy.ts` and `src/lib/auth/session.ts`; reserve `getUser()` for auth mutations (`/api/auth/verify-invite`, `/auth/callback`).
  - Deduplicate loaders with `React.cache()`, select only needed columns, parallelize queries with `Promise.all`, and cache low-churn reads (`getPublicWorkspaceSettings()` 60s w/ `2.5s` timeout; `getWorkspaceStorageUsage()` 5m via `get_storage_usage_breakdown`, invalidated on writes).
- **Minimal Bandwidth, Egress & Storage:**
  - **Zero dead JS leaks:** Never import `zod` into client components (keep shared constants in zero-dep files); lazy-load `three`, `@supabase/supabase-js`, `exifr`, `fflate`, `@jsquash/webp`, and non-critical overlays via dynamic `import()`.
  - **Thumbnail-first & lazy full-res:** SSR/grids sign `480px` thumbs (`loading="lazy"` below fold); lazy-sign `1920px` `fullUrl` via `POST /api/media/sign` (`source: "photos" | "feed"`) on lightbox open; preload at most `index + 1` (skip on `Save-Data` / `2g`).
  - **Aggressive safe caching:** Upload immutable UUID objects with `cacheControl: "31536000"`; `public/sw.js` caches `ojt-photos` `.webp` by stable path (stripping `?token=`, max `300`, purged on sign-out, never caching `ojt-docs`); serve responsive `srcSet`; use weak `ETag`/`304` and visibility-gated polling (`3–5m`).
  - Keep `experimental.staleTimes` (`dynamic: 30`, `static: 180`), `optimizePackageImports: ["lucide-react"]`, `loading.tsx` skeletons, and direct browser uploads/ZIP assembly.
- **CPU, GPU, RAM & `/world` 3D Hygiene:**
  - **UI GPU/RAM:** Animate only compositor properties (`transform`, `opacity`); rAF-throttle observers; return `null` when overlays are idle; close bitmaps, zero canvas dimensions (`width = height = 0`), and `URL.revokeObjectURL` in `finally`; stream ZIPs via `ZipPassThrough`.
  - **`/world` 3D Invariants:** Zero per-frame Three.js allocations (reuse scratch vectors/samples); batch repeated poles/trees/markings/guardrails/props in `InstancedMesh` (`frustumCulled = false` on wide spans); keep `renderer.shadowMap.autoUpdate = false` with texel-snapped player-following shadow frustum (`updateDynamicSunShadow`, rebaking every `12m`); cull distant outer chunks via throttled `updateDistanceLod`; enforce 1:1 `SpatialHitboxGrid` + exact oriented segment-capsule vehicle hitboxes (`vehicle-hitboxes.ts`) for walking & riding + zero-GC Octile A* pathfinding; dispose WebGL resources & stop Web Audio nodes on unmount.
  - **Graphics-Tier-Aware UI, Motion & 3D FX (`potato | eco | balanced | high`):** Every `/world` UI or 3D change (overlays, HUDs, modals, mini-games, animations, FX) MUST differentiate per tier via `getWorldUiFxProfile(quality)` / `isLowQuality` / `isPotatoQuality` (`src/lib/world/graphics-profile.ts`):
    - `potato`: solid scrims (no `backdrop-blur`), no shadows/continuous loops/particles/3D trails/hit-sparks, instant transitions, 30 FPS cap.
    - `eco`: no `backdrop-blur`, light shadows, fast 2D flights (`~230ms`), no glows/confetti, halved 3D trails & reduced hit-sparks.
    - `balanced`: subtle `backdrop-blur-xs/sm`, curved card flights + deal stagger + ambient tint, full 3D combat/court FX, no confetti.
    - `high`: full `backdrop-blur-md`, layered glows/shadows, spring motion, victory confetti/particles, full 3D trails/sparks/props.
- **Next.js 16 & React 19 Hygiene:**
  - Use `{ error: unknown; retry: () => void }` in `error.tsx`/`global-error.tsx`; keep `not-found.tsx` a Server Component.
  - Bypass `/manifest.webmanifest`, `/apple-icon`, `/pwa-icon/*` and allow authenticated `/reset-password` sessions in `src/proxy.ts` / `src/lib/supabase/proxy.ts`.
  - Avoid `setState` in `useEffect` (`react-hooks/set-state-in-effect`); use `useSyncExternalStore` or keyed state `{ value, forKey }`. Omit deprecated `Permissions-Policy` directives (`interest-cohort=()`).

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

- Never commit `.env*` files or hardcode/echo secrets.
- Enforce `import "server-only";` in every server-only module (`supabase/admin`, `auth/session|invite|onboarding-service`, `workspace/*`, `share/share-service`, `photos/*`, `documents/document-service`, `feed/*-queries|*-service`, `notifications/notification-service`, `profile/profile-queries`, `timeline/*queries`, `reports/queries|weekly-reflection-service`, `world/world-queries`, `r2/*`).
- Never trust `getSession()` alone on server; validate invite codes (`scrypt` + `timingSafeEqual`) & `CRON_SECRET` in constant time; enforce distributed rate limits via `check_rate_limit()`.

---

## 8. UI/UX, Design System & Mobile Craft

**Direction:** Quiet Swiss utility (Linear / Things), mobile-first, light-first + dark mode + 5 admin-selectable `[data-accent]` palettes (`cobalt`, `slate`, `emerald`, `amber`, `violet`). Hierarchy comes from typography, spacing, and crisp 1px hairlines—not shadows or fluff. Photos are the primary artifact.

### Surface & Color Tokens (`src/app/globals.css`)
| Token | Light (Default) | Dark | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-sidebar` | `#FAFAFA` | `#0B0B0D` | Collapsible desktop sidebar (`220px` <-> `56px`) |
| `--bg-canvas` | `#FFFFFF` | `#0F0F11` | Primary workspace canvas |
| `--bg-surface` | `#FFFFFF` | `#151518` | Popovers, menus, dialogs, lightboxes |
| `--bg-input` | `#FFFFFF` | `#111114` | Inputs and selects |
| `--bg-subtle` | `#F4F4F5` | `#1C1C20` | Hover/active fills, skeletons |
| `--border-hairline` | `#E4E4E7` | `#26262B` | 1px architectural dividers |
| `--ink-primary` / `--ink-muted` | `#111113` / `#6E6E77` | `#F4F4F5` / `#8F8F99` | Primary and secondary copy |
| `--accent` / `--accent-soft` | Preset (`#2563EB`) | Preset (`#3B82F6`) | CTAs, focus rings, progress fill, active markers |
| `--status-success` / `--status-danger` | `#15803D` / `#DC2626` | `#22C55E` / `#F87171` | Completion and destructive/error states |

### Layout, Interaction & Anti-Slop Principles
- **Typography & Radii:** `Plus Jakarta Sans` (`-0.02em` headings), `JetBrains Mono` + `tabular-nums` for hours/dates/sizes/tokens, tight radii (`rounded-md`/`rounded-lg`), flat hairline elevation (`--shadow-popover` only on floating overlays).
- **Mobile-First Craft:** Persistent mobile chrome (glassmorphic header + bottom dock, `h-9`/`h-10` taps, pointer-gated hovers, `touch-action: manipulation`), no redundant titles, key filters above heavy previews, all admin flows reachable on mobile, full desktop width.
- **Overlay & Navigation Integrity:**
  - Portal `position: fixed` popovers/modals triggered inside `backdrop-filter` containers to `document.body` so blur layers never trap positioning.
  - Never hardcode a static back link on shared detail routes (e.g., `/profile/[id]`); pass allowlisted return sources or fall back to safe same-origin `router.back()`.
- **Zero Redundant Helper Copy:** Omit filler subtitles, instructional paragraphs, or repetitive hints unless required for an irreversible constraint. Let labels, pills, and icon `aria-label`s speak.
- **Snappy Motion, Graphics-Tier Scaling & Clean Copy:** Fast `120ms` color/border/opacity transitions, native `<dialog>` fades, reduced-motion view transitions; in `/world`, always gate blur, glows, shadows, card flights, and particles through `getWorldUiFxProfile(quality)` so `potato`/`eco`/`balanced`/`high` each deliver tailored visuals without lag—no decorative gradients, sparkles, emojis, or dev jargon (`R2 key`, `RLS`, `blob`) in user-facing UI.

---

## 9. Engineering Guardrails, Verification & Auto-Ship Workflow

- **Modularity & Strict Typing:** Keep `src/components/` & non-test `src/lib/` files `< 500` LOC, Route Handlers `<= 60` LOC, strict TS (`noImplicitAny`, `noUncheckedIndexedAccess`, zero unchecked `any`), Zod validation on all API inputs, and Vitest coverage for core `src/lib/` logic.
- **Verification Gate (Windows PowerShell 5.1 — use `;` and `$LASTEXITCODE`, never `&&`):**
  ```powershell
  rtk err npm run typecheck; if ($LASTEXITCODE -eq 0) { rtk err npm run test }; if ($LASTEXITCODE -eq 0) { rtk err npm run lint }; if ($LASTEXITCODE -eq 0) { rtk err npm run build }
  ```
  Confirm every `src/components/` & non-test `src/lib/` file is `< 500` LOC, every `src/app/api/**/route.ts` is `<= 60` LOC, and client chunks have zero `zod` or eager `@supabase/supabase-js` leaks before shipping.
- **Project Release & Migration Autonomy (`it-ojt`):**
  - After verification passes on completed `it-ojt` changes, **automatically** stage explicit files (`git add <paths>`), create clean conventional commits, and push to `origin/main` (triggering Vercel & Netlify deploys). Never run destructive git commands (`reset --hard`, `push --force`).
  - Whenever new additive SQL files exist under `supabase/migrations/`, **automatically** apply them live to Supabase project `hrlwzbclsheotdkihalj` via Management API (`POST https://api.supabase.com/v1/projects/hrlwzbclsheotdkihalj/database/query`): acquire PAT via `request_secret` (`delivery: "file"`), send UTF-8 JSON (`[System.IO.File]::ReadAllText(...)` -> `ConvertTo-Json -Compress` -> `UTF8.GetBytes(...)`), and run a post-migration check confirming new columns/constraints, `authenticated` `UPDATE` grants on `profiles` excluding `role`, `tables_without_rls = 0`, and `anon_table_grants = 0`.
