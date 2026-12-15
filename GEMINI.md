# GEMINI.md — IT OJT Documentation Workspace (`it-ojt`)

> Source of truth for data contracts, RLS security, storage, `/world` 3D engine, multiplayer, timezone math, performance, design tokens, and engineering standards. Keep **invariants-only** and strictly under **24,000 bytes** so the full contract loads without truncation.

---

## 1. Project Overview & Core Modules

**Purpose:** Private, mobile-first Next.js app on **Vercel (`sin1`)** + free **Netlify** mirror for IT OJT teammates to log daily hours, document shift work (photos & PDFs), post casual updates, hang out in a realtime 3D island, and export supervisor/school reports.

- **Single Private Workspace:** Invite-code-gated (Email/Password + Reset + Google OAuth); first user becomes `admin`. No multi-tenant switching.
- **Logs & Gallery (`/` & `/day/[date]`):** Daily shift logs (`time_in`, `time_out`, `break_minutes`, `rendered_hours`, `day_status`, `summary`), `ojt_start_date`/`required_hours`, progress bar, `My Docs`/`All Team`, teammate/tag/search filters, 4-level Timeline (`Month -> Week -> Day -> Hour`), Folders, bulk photo edit/delete.
- **Approval Gate (`/review`):** Non-admin official uploads start `pending` (admins auto-approve). Only `approved` photos appear in `All Team`, Reports, and Share Links; uploaders see own `pending`/`rejected` items w/ notes + 1-tap resubmit.
- **Team Feed (`/feed`):** 2-col social wall (`feed_posts`, `feed_post_media`, `feed_reactions`, `feed_comments` w/ replies), up to 8 WebP photos, RLS visibility (`team|admins|only_me`), `Asia/Manila` timestamps, edit/pin/unreact, admin media pruning—isolated from official docs/reports/shares.
- **Batch Upload (`/upload`):** Mobile/dropzone picker (concurrency `3`), client EXIF + WebP compression, preset & batch tags.
- **Reports, Reflections, Vault & Sharing (`/reports`, `/share/[token]`):** `@media print` Weekly/Monthly/Custom DTR + Photo Appendix + `weekly_reflections`, Excel-safe CSV DTR, client store-only ZIP (`fflate`), private PDF Vault (`ojt_documents`/`ojt-docs`), revocable SHA-256 read-only Share Links.
- **3D OJT Island (`/world`):** Lazy Three.js (`^0.187.0`) multiplayer PH urban city (`210m × 145m` / `8400 × 5800`, wide 2-lane boulevards), silent pre-boot GPU detection (`potato|eco|balanced|high`) + saved `worldRenderSettings`, full-page Island Hub menu, OJT Studio (desks, corkboard, standup, server room, pantry, mailbox, Playroom w/ **UNO** & **Tic-Tac-Toe**), 4 enterable shops (`Moby Gym` + Boxing Ring, `Seven Evelyn`, `Jabili`, `Starsbak`, vertical portrait kiosks), `1v1–3v3` & Kuroko 1v1 Basketball, PH urban streetscape & 1-tap vendors, NPCs, multi-skin **BAYAN** Jeepneys, 5 PH motorcycles + TODA Tricycles w/ drifting & AudioWorklet synth, Petro-OJT, Drift Arena, Biker Tambayan. All mini-games open pre-match setup pickers & playable practice drills.
- **Profiles, Settings & PWA (`/settings`, `/profile/[id]`, `/offline`):** Profile + practicum fields (`school_name`, `program_section`, `student_id`, `adviser_name`), square WebP avatar, synced `ui_preferences`, Notification Bell (`GET /api/notifications`), walkthroughs, Admin controls, PWA manifest/icons, `/offline`, Next.js 16 error/404 boundaries.

---

## 2. Tech Stack & Domain Layout

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.5.1` (App Router, React 19, TS strict) | `src/proxy.ts`, Server Components, `loading.tsx`, Route Handlers |
| **UI & 3D** | Tailwind v4, shadcn/ui, `lucide-react`, `next-themes`, `three ^0.187.0` | Swiss tokens, light/dark + 5 `[data-accent]` presets, lazy WebGL `/world` |
| **Auth & DB** | Supabase (`@supabase/ssr`, PostgreSQL + RLS, ES256 JWKS) | Zero-recursion RLS, local `getClaims()`, rate limiting, additive SQL |
| **Media** | Private Supabase Storage (`ojt-photos`, `ojt-docs`), `exifr`, WebP, `fflate` | Direct browser uploads, 5 MB WebP / 10 MB PDF caps, zero server proxy |
| **Checks & Host** | `zod`, `server-only`, `vitest 5.1.2`, Vercel (`sin1`) + Netlify | Runtime validation, secret isolation, unit tests, `ap-southeast-1` colocation |

**Boundaries:** Route Handlers `<= 60` LOC delegating to `src/lib/`; `src/components/` & non-test `src/lib/` `< 500` LOC.
- `src/proxy.ts` — Session refresh, route guards, PWA & `/reset-password` bypasses.
- `src/app/(auth)/`, `auth/callback/` — `/login`, `/signup`, `/onboarding`, `/forgot-password`, `/reset-password`, PKCE callback.
- `src/app/(workspace)/` — `/`, `/day/[date]`, `/feed`, `/upload`, `/review`, `/reports`, `/settings`, `/profile/[id]`, `/world`.
- `src/app/share/[token]/`, `offline/`, `api/` — Public SSR share view (zero `anon` DB policies), offline fallback, slim API handlers (`auth/*`, `daily-logs`, `weekly-reflections`, `uploads/presign`, `photos/*`, `documents/*`, `media/sign`, `feed/*`, `notifications`, `profile/*`, `share-links/*`, `workspace/*`, `cron/cleanup-orphans`).
- `src/components/`, `src/lib/`, `supabase/migrations/` — Domain-grouped UI, services (`r2` = Supabase Storage), additive SQL only.

---

## 3. Database Schema & RLS Contract (Supabase PostgreSQL)

All schema changes must be **additive** migrations in `supabase/migrations/`. Never run destructive wipes (`db:wipe`, live `DROP TABLE`).

1. **`profiles`:** `id` (PK -> `auth.users`), `full_name`, `avatar_url`, `headline` (`<= 80`), `bio` (`<= 300`), `school_name` (`<= 120`), `program_section` (`<= 80`), `student_id` (`<= 40`), `adviser_name` (`<= 100`), `role` (`'admin' | 'member'`), `ojt_start_date`, `required_hours` (`> 0`, default `486`), `ui_preferences jsonb`, `created_at`.
   - **Invite Gate Invariant:** Never auto-create `profiles` via `auth.users` trigger. Users stay without a `profiles` row until `POST /api/auth/verify-invite` validates the code and inserts it; signed-in users without a profile redirect to `/onboarding`.
2. **`workspace_settings`** (singleton `id = 1`): `workspace_name`, `invite_code_hash` (`scrypt`) + `invite_code_ciphertext`/`hint`/`updated_at`/`updated_by` (all `invite_code_*` revoked from `authenticated`/`anon`), `timezone` (`'Asia/Manila'`), `default_required_hours`, `default_break_minutes` (`0..480`), `preset_tags text[]`, `organization_name`, `supervisor_name`, `accent_preset` (`cobalt|slate|emerald|amber|violet`), `updated_at`.
3. **`daily_logs`:** `id`, `user_id`, `log_date` (`Asia/Manila`), `time_in`, `time_out`, `break_minutes` (`0..480`), `rendered_hours` (`0..24`), `day_status` (`regular|wfh|holiday|leave|absent|suspended`), `summary`, `unique (user_id, log_date)`.
4. **`weekly_reflections`:** `id`, `user_id`, `iso_week_start`, `key_learnings` (`<= 3000`), `challenges` (`<= 2000`), `next_steps` (`<= 2000`), `unique (user_id, iso_week_start)`; member-readable, own-row writable.
5. **`photos`:** `id`, `user_id`, `r2_key` (unique), `thumb_r2_key` (unique), `captured_at` (UTC `timestamptz`), `log_date` (`Asia/Manila`, joins `daily_logs` via `(user_id, log_date)`—no `daily_log_id` FK), `captured_hour` (`0..23`), `caption`, `tags text[]`, `width`, `height`, `size_bytes` (`<= 5 MB`), `mime_type` (`'image/webp'`), `status` (`'pending'|'approved'|'rejected'`), `reviewed_by`, `reviewed_at`, `rejection_reason`, `created_at`.
6. **`ojt_documents`:** `id`, `user_id`, `storage_key` (unique, `docs/{uid}/%`, immutable via trigger), `title` (`<= 120`), `category` (`dtr|certificate|endorsement|moa|evaluation|other`), `file_name`, `size_bytes` (`<= 10 MB`), `mime_type` (`'application/pdf'`), `created_at`; own-or-admin RLS.
7. **`share_links`:** `id`, `token_hash` (unique SHA-256 hex of `>= 32`-char token; plaintext shown once), `created_by`, `label`, `scope_type` (`'intern'|'team'`), `target_user_id`, `date_from`, `date_to`, `expires_at`, `revoked_at`, `created_at`.
8. **Feed & Infra:** `feed_posts`, `feed_post_media`, `feed_reactions`, `feed_comments` (visibility enforced in RLS); admin-only `workspace_audit_logs`; service-role-only `private.rate_limit_buckets` + RPCs `check_rate_limit()`, `clear_rate_limit()`, `get_storage_usage_breakdown(p_photos_bucket, p_docs_bucket)`.

**Indexes, RLS & Rollout:**
- Indexes on `daily_logs(user_id, log_date desc)`, `weekly_reflections(user_id, iso_week_start desc)`, `photos(log_date desc, captured_hour asc)`, `photos(user_id, log_date desc, captured_hour asc)`, `photos gin(tags)`, `ojt_documents(user_id, created_at desc)`, `share_links(created_by|target_user_id)`, `workspace_audit_logs(created_at desc)`.
- **Zero-Recursion RLS:** Use unexposed `private.is_workspace_member()` / `private.is_workspace_admin()` (`SECURITY DEFINER`, `SET search_path = ''`, reading `(select auth.uid())`). Zero `anon` table grants/policies.
- **`profiles` Hardening & Atomic Guards:** Column `GRANT UPDATE (full_name, avatar_url, headline, bio, school_name, program_section, student_id, adviser_name, ojt_start_date, required_hours, ui_preferences)` + `BEFORE UPDATE` triggers blocking non-`service_role` `role` edits and enforcing atomic last-admin protection; use atomic PostgreSQL RPCs for concurrent mutations (`SKIP LOCKED` rate-limit pruning, atomic `ui_preferences` JSONB merge).
- **Ownership & Zero-Downtime:** `daily_logs`/`weekly_reflections` write restricted to `auth.uid() = user_id`; `photos` (`interns/{uid}/%`) & `ojt_documents` (`docs/{uid}/<uuid>.pdf` strict UUID regex) validate prefixes + immutable-key triggers. Fail soft on PostgreSQL `42703` until migrations apply.

---

## 4. Storage & Direct Media Pipeline

- **Private Buckets (`public = false`):** `ojt-photos` (`5 MB` `image/webp`), `ojt-docs` (`10 MB` `application/pdf`). Every read uses short-lived server-signed URLs.
- **Server-Generated Keys Only:** `interns/{uid}/{YYYY-MM}/{YYYY-MM-DD}/{uuid}[_thumb].webp`, `feed/{uid}/{YYYY-MM}/{uuid}[_thumb].webp`, `avatars/{uid}/{uuid}.webp` (256×256 WebP; Google `https://` URLs pass through `resolveAvatarUrl`), `docs/{uid}/{uuid}.pdf`.
- **Direct Upload Flow:** (1) Lazy `exifr` (`reviveValues: false`): honor `OffsetTimeOriginal`, else interpret naive EXIF as **`Asia/Manila` (`+08:00`)**; fallback `?date` -> `lastModified` -> now; throw `UnsupportedImageFormatError` on undecodable `.heic`/`.heif`. (2) Browser WebP compress (`1920px @ 0.82` w/ retry if >5 MB; `480px @ 0.75` thumb). (3) Server `createSignedUploadUrl` -> direct upload (concurrency `3`) -> DB commit (delete Storage objects on DB failure).
- **Signed Reads & Lifecycle:** `presignPhotoReadBatch` / `POST /api/media/sign` chunk `createSignedUrls` (`3600s` TTL) by `100` keys w/ 30m LRU & timeout guards (`/share/[token]` checks active SHA-256 `token_hash` + scope/date bounds). Delete Postgres row first, then Storage objects & cache. Admin `/api/workspace/storage/prune-feed` (`30|60|90d`); daily `/api/cron/cleanup-orphans` (`0 3 * * *` UTC, constant-time `CRON_SECRET`, >24h orphans).

---

## 5. Timezone, Calendar & OJT Progress Rules

- **Single Source (`src/lib/time/`):** Serverless runs in UTC—never use naive `toISOString().slice(0, 10)` or `getHours()`. Store UTC `captured_at` and derive `log_date` (`YYYY-MM-DD`) and `captured_hour` (`0..23`) in **`Asia/Manila` (`UTC+08:00`)**.
- **ISO Weeks & `OJT Week #`:** Mon–Sun: `Math.floor(calendarDaysBetween(mondayOf(ojt_start_date), mondayOf(targetDate)) / 7) + 1`; dates before `ojt_start_date` display `Pre-OJT`. Month View/Reports filter strictly by `log_date` month; Week View/Exports span full Mon–Sun.
- **Rendered Hours:** Auto-suggest `Math.max(0, ((time_out - time_in) - break_minutes) / 60)` unless manually overridden (preserve override w/ 1-tap `Recalculate`). `remaining_hours = Math.max(0, required_hours - SUM(rendered_hours))`.

---

## 6. Engineering Must-Haves, Performance, `/world` 3D & Multiplayer

### Core Disciplines (Apply Everywhere)
- **Never Ship Visuals Blind:** Passing `typecheck`/`test`/`build` never proves layout, mobile landscape, lighting, or 3D proportions work. For non-trivial UI/layout/3D changes, render in headless Playwright (desktop, mobile portrait/landscape `844×390`, 3D High + Potato) and inspect real pixels before shipping; keep lighting exposure balanced (`0%` clipped whites) and isometric sightlines free of overhead beams/wires.
- **Measure Honestly:** Report exact deltas (draw calls, tris, CPU ms, bundle impact) and state explicitly what was not benchmarked (SwiftShader ≠ physical phone GPU FPS). Never oversell an optimization.
- **Couple-Safe Editing (Zero Drift):** Update all linked sides in one pass (`3D mesh <-> hitbox <-> station <-> test`; `SQL <-> RLS/GRANT <-> Zod <-> API <-> UI`). Never duplicate magic numbers across layers.
- **Design Async & Realtime for Chaos:** Every multiplayer/async flow must handle: (1) **simultaneous starts** via deterministic tie-breaker (`shouldAdoptRemoteLobby`), (2) **out-of-order events** via upsert/bootstrap (`createRemoteAvatarFromMove`, `reconcilePresenceState` syncing `activeShopId`/interior/`activeActivity`, `sendWorldEvent` default `allowSolo = true`), (3) **rapid edge clicks between ticks** via latch + consume (`latchFullCourtInput`), and (4) **disconnects/unmounts** via `leave` broadcast, bot handoff, and `pickNextHumanHost` + 60fps client visual smoothing.
- **Zero-GC Hot Paths & O(1) Renders:** Zero per-frame allocations (`{}`, `[]`, `new Vector3`) in `rAF`/physics/collision loops (use scratch structs, `SpatialHitboxGrid.resolveCircleMoveInto`, squared-distance broadphase in `vehicle-hitboxes.ts`). Never run `O(N×M)` `.filter()/.find()` inside React `.map()` loops—pre-index with `Map` + `useMemo`.
- **Lock Real Bug Fixes with Regression Tests:** Every non-trivial fix gets a minimal deterministic Vitest test covering the exact failure mode so future edits cannot reintroduce it.

### Web, SSR & Bandwidth Efficiency
- **Colocation & SSR:** Pin Vercel to `sin1` (`ap-southeast-1` DB); verify sessions locally with `getClaims()` (`< 1 ms` JWKS) in `proxy.ts`/`session.ts` (reserve `getUser()` for auth mutations). Deduplicate with `React.cache()`, select needed columns, parallelize via `Promise.all`, cache low-churn reads (`getPublicWorkspaceSettings()` 60s w/ 2.5s timeout; `getWorkspaceStorageUsage()` 5m).
- **Minimal JS & Egress:** Zero `zod` or eager `@supabase/supabase-js` in client chunks; dynamically import `three`, `exifr`, `fflate`, `@jsquash/webp`, and heavy overlays. Thumb-first SSR (`480px`), lazy-sign `1920px` `fullUrl` on lightbox open (preload `<= index + 1`, skip on `Save-Data`/`2g`). Immutable `cacheControl: "31536000"`, `public/sw.js` caches `ojt-photos` `.webp` stripping `?token=` (max `300`, purge on sign-out, never `ojt-docs`), weak `ETag`/`304`, `staleTimes` (`30`/`180`), `optimizePackageImports: ["lucide-react"]`, direct ZIP streaming (`ZipPassThrough`), bitmap/canvas/blob cleanup in `finally`.
- **Next.js 16 & React 19 Hygiene:** Use `{ error: unknown; retry: () => void }` in error boundaries; keep `not-found.tsx` a Server Component; bypass PWA manifest/icons & allow authenticated `/reset-password` in `proxy.ts`; avoid `setState` in `useEffect` (prefer `useSyncExternalStore` or keyed state); omit deprecated `Permissions-Policy` directives.

### `/world` 3D & Graphics-Tier Invariants
- **Static Batching, Sculpting & Instant Switching:** Route static districts, exteriors, and shop shells through `optimizeStaticSubtree()` (`scene-optimizer.ts`) with explicit `liveRoots`/`liveMaterials` allowlists + `matrixAutoUpdate = false`; batch repeated props in `InstancedMesh` (`frustumCulled = false`). Use sculpted profiles (`softBox`, `turnedProfile`, `ExtrudeGeometry`) for hero silhouettes with low bevel/radial segments (`bevelSegments <= 2`) + geometry sharing/batching—never high-poly unbatched scatter props. Keep `shadowMap.autoUpdate = false` w/ `updateDynamicSunShadow` (`12m` rebake) and `updateDistanceLod`. Hide extra lights (`visible = false`) on `potato` boot for fragment savings, but dim via `intensity = 0` on live switches from higher tiers to avoid shader-recompile stalls; keep unified `ACESFilmicToneMapping`, rAF-deferred PMREM, and explicit Save Settings persistence (`ui_preferences.worldRenderSettings`).
- **1:1 Proportions, GPU Disposal & Audio Hygiene:** Register static hitboxes only for geometry visible on all 4 tiers (no invisible Potato/Eco walls); keep 3D kiosks human-scale (`<= 1.70m`); always pass `maxWidth` to `ctx.fillText()` on procedural 2D canvas signs so labels never clip. Detach shared-kit rigs (`rig.dispose()`) *before* `disposeObject3DTree()` on removable interiors/props so shared GPU buffers survive exits, and ensure disposal sweeps `Mesh`, `InstancedMesh`, `LineSegments`, `Sprite`, and `emissiveMap`. Initialize Web Audio / `AudioWorklet` lazily on user gesture, gate DSP complexity by graphics tier, and tear down all nodes on dismount/unmount.
- **4-Tier Visual Scaling (`potato|eco|balanced|high`):** Gate every `/world` UI overlay, animation, and 3D FX via `getWorldUiFxProfile(quality)` / `isLowQuality` / `isPotatoQuality`:
  - `potato`: solid scrims (no blur), no shadows/loops/particles/3D trails/sparks, instant transitions, 30 FPS cap.
  - `eco`: no blur, light shadows, fast 2D flights (`~230ms`), no glows/confetti, halved trails & sparks.
  - `balanced`: subtle `backdrop-blur-xs/sm`, curved flights + stagger + ambient tint, full 3D FX, no confetti.
  - `high`: full `backdrop-blur-md`, layered glows/shadows, spring motion, confetti/particles, full 3D FX.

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

- Never commit `.env*` or hardcode/echo secrets.
- Enforce `import "server-only";` in every server-only module (`supabase/admin`, `auth/session|invite|onboarding-service`, `workspace/*`, `share/share-service`, `photos/*`, `documents/document-service`, `feed/*-queries|*-service`, `notifications/notification-service`, `profile/profile-queries`, `timeline/*queries`, `reports/queries|weekly-reflection-service`, `world/world-queries`, `r2/*`).
- Never trust `getSession()` alone on server; verify invite codes (`scrypt` + `timingSafeEqual`) & `CRON_SECRET` in constant time; enforce `check_rate_limit()`.

---

## 8. UI/UX, Design System & Mobile/PWA Craft

**Direction:** Quiet Swiss utility (Linear / Things), mobile-first, light-first + dark + 5 `[data-accent]` presets (`cobalt`, `slate`, `emerald`, `amber`, `violet`). Hierarchy from typography, spacing, and 1px hairlines—photos are the primary artifact.

| Token (`globals.css`) | Light | Dark | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-sidebar` / `--bg-canvas` | `#FAFAFA` / `#FFFFFF` | `#0B0B0D` / `#0F0F11` | Collapsible sidebar (`220px<->56px`) & canvas |
| `--bg-surface` / `--bg-input` | `#FFFFFF` / `#FFFFFF` | `#151518` / `#111114` | Modals, popovers, inputs |
| `--bg-subtle` / `--border-hairline` | `#F4F4F5` / `#E4E4E7` | `#1C1C20` / `#26262B` | Hover/active fills, skeletons, 1px dividers |
| `--ink-primary` / `--ink-muted` | `#111113` / `#6E6E77` | `#F4F4F5` / `#8F8F99` | Primary and secondary copy |
| `--accent` / `--status-success` / `--status-danger` | `#2563EB` / `#15803D` / `#DC2626` | `#3B82F6` / `#22C55E` / `#F87171` | CTAs, progress, completion, errors |

- **Typography & Craft:** `Plus Jakarta Sans` (`-0.02em` headings), `JetBrains Mono` + `tabular-nums` for numbers/dates/tokens, tight radii (`rounded-md`/`lg`), flat elevation (`--shadow-popover` on overlays only), `120ms` compositor transitions. No decorative gradients, sparkles, emojis, filler subtitles, or dev jargon (`R2 key`, `RLS`, `blob`).
- **Capability-Gated Mobile, Landscape & PWA Ergonomics:** Gate desktop hover/controls by `[@media(hover:hover)_and_(pointer:fine)]` and short viewports by `max-height: 520px/540px` (never width-only `md:`—landscape phones trigger `md:`!). Hide workspace sidebar/dock in compact landscape on `/world`; keep `h-9`/`h-10` tap targets & `touch-action: manipulation`; block accidental PWA text selection & OS copy callouts on chrome/canvases while preserving inputs & `.select-text`.
- **Overlays, Kiosks, Active HUDs & Nav:** Portal `position: fixed` popovers out of `backdrop-filter` containers to `document.body`; keep store kiosks vertical portrait (`StoreModalShell size="kiosk"`, `440px` terminal width + compact landscape fallback); keep active mini-game HUDs minimal once play starts (live state + single Pause/Menu trigger + quick Exit, stripping setup/format/guide clutter); pass allowlisted return sources or same-origin `router.back()` on shared detail routes.

---

## 9. Guardrails, Verification & Auto-Ship Workflow

- **Modularity & Pre-Splitting:** Pre-split pure helpers before editing any file `>= 465` LOC so every `src/components/` & non-test `src/lib/` file stays strictly `< 500` LOC and every `src/app/api/**/route.ts` stays `<= 60` LOC. Strict TS (`noImplicitAny`, `noUncheckedIndexedAccess`, zero unchecked `any`), Zod API validation, Vitest coverage. Keep `GEMINI.md` invariants-only and `< 24,000` bytes.
- **Verification Gate (Windows PowerShell 5.1 — `;` + `$LASTEXITCODE`, never `&&`):**
  ```powershell
  rtk err npm run typecheck; if ($LASTEXITCODE -eq 0) { rtk err npm run test }; if ($LASTEXITCODE -eq 0) { rtk err npm run lint }; if ($LASTEXITCODE -eq 0) { rtk err npm run build }
  ```
  Verify `< 500` LOC (`-LiteralPath`), `<= 60` API LOC, and zero `zod` or eager `@supabase/supabase-js` client chunk leaks before shipping.
- **Project Release & Migration Autonomy (`it-ojt`):**
  - After verification passes on completed `it-ojt` changes, **automatically** stage explicit files (`git add -- <paths>`), create clean conventional commits, and push to `origin/main` (triggering Vercel & Netlify deploys). Keep `netlify.toml` pinned to `NODE_VERSION = "22"` with no uninstalled `[[plugins]]` blocks so Netlify's auto-managed Next.js Runtime v5 stays in lockstep with Vercel (`sin1`). Never run destructive git commands (`reset --hard`, `push --force`).
  - Whenever new additive SQL files exist under `supabase/migrations/`, **automatically** apply them live to Supabase project `hrlwzbclsheotdkihalj` via Management API (`POST https://api.supabase.com/v1/projects/hrlwzbclsheotdkihalj/database/query`): acquire PAT via `request_secret` (`delivery: "file"`), send UTF-8 JSON (`[System.IO.File]::ReadAllText(...)` -> `ConvertTo-Json -Compress` -> `UTF8.GetBytes(...)`), and run a post-migration check confirming new columns/constraints, `authenticated` `UPDATE` grants on `profiles` excluding `role`, `tables_without_rls = 0`, and `anon_table_grants = 0`.
