# GEMINI.md — IT OJT Documentation Workspace (`it-ojt`)

> Invariants-only source of truth (`< 24,000` bytes) for schema, RLS, storage, `/world` 3D engine, multiplayer, timezone math, performance, design tokens, and release rules.

## 1. Overview & Core Modules

Private, mobile-first Next.js workspace on **Vercel (`sin1`)** + free **Netlify** mirror for IT OJT teammates: shift hours, work photos/PDFs, team feed, realtime 3D island, and supervisor/school exports.

- **Workspace Gate:** Single private workspace (no tenant switching); invite-code-gated (Email/Password + Reset + Google OAuth); first user = `admin`.
- **Logs & Gallery (`/` & `/day/[date]`):** Shift logs, OJT progress bar, `My Docs`/`All Team`, teammate/tag/search filters, 4-level Timeline (`Month -> Week -> Day -> Hour`), Folders, bulk photo edit/delete.
- **Approval Gate (`/review`):** Non-admin official uploads start `pending` (admins auto-approve); only `approved` photos enter `All Team`, Reports, Share Links; uploaders see own `pending`/`rejected` w/ notes + 1-tap resubmit.
- **Team Feed (`/feed`):** 2-col social wall, <=8 WebP photos, RLS visibility (`team|admins|only_me`), `Asia/Manila` timestamps, edit/pin/unreact, admin pruning—isolated from official docs/reports/shares.
- **Batch Upload (`/upload`):** Mobile/dropzone picker (concurrency `3`), client EXIF + WebP compress, preset & batch tags.
- **Reports, Vault & Sharing (`/reports`, `/share/[token]`):** `@media print` Weekly/Monthly/Custom DTR + Photo Appendix + `weekly_reflections`, Excel-safe CSV DTR, store-only ZIP (`fflate`), private PDF Vault, revocable SHA-256 read-only Share Links.
- **3D OJT Island (`/world`):** Lazy Three.js (`^0.187.0`) multiplayer PH city (`210m × 145m` / `8400 × 5800`, 2-lane boulevards), silent GPU detection (`potato|eco|balanced|high`) + saved `worldRenderSettings`, Island Hub, collapsible Live Chatbox + circular avatar minimap pins, OJT Studio (desks, corkboard, standup, server room, pantry w/ Damo Matcha, mailbox, Playroom: **UNO** & **Tic-Tac-Toe**), 4 enterable shops (`Moby Gym` + Boxing Ring, `Seven Evelyn`, `Jabili`, `Starsbak` w/ Damo Matcha; portrait kiosks), `1v1–3v3` & Kuroko 1v1 Basketball, NW Meadow **Badminton**, SE Meadow **Pickleball** (auto male-avatar glam + *kumekembot*), West Meadow 3-lap **Karting Circuit** (drift-boost + 2 AI rivals), PH urban streetscape (`Torbetet`, **Ilocos Empanada**, roaming **Malunggay Pandesal** vendor + spatial jingle), NPCs, multi-skin **BAYAN** Jeepneys, 5 PH bikes + TODA Tricycles (AudioWorklet synth + live cinema Montage), Petro-OJT, Biker Tambayan. Mini-games open pre-match pickers & practice drills.
- **Profiles, Settings & PWA (`/settings`, `/profile/[id]`, `/offline`):** Profile + practicum fields, square WebP avatar, synced `ui_preferences`, Notification Bell (`GET /api/notifications`), walkthroughs, Admin controls, PWA manifest/icons, `/offline`, Next.js 16 error/404 boundaries.

## 2. Tech Stack & Domain Layout

| Layer | Stack | Role |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.5.1` (App Router, React 19, TS strict) | `src/proxy.ts`, Server Components, `loading.tsx`, Route Handlers |
| **UI & 3D** | Tailwind v4, shadcn/ui, `lucide-react`, `next-themes`, `three ^0.187.0` | Swiss tokens, light/dark + 5 `[data-accent]` presets, lazy WebGL `/world` |
| **Auth & DB** | Supabase (`@supabase/ssr`, PostgreSQL + RLS, ES256 JWKS) | Zero-recursion RLS, local `getClaims()`, rate limiting, additive SQL |
| **Media** | Private Supabase Storage (`ojt-photos`, `ojt-docs`), `exifr`, WebP, `fflate` | Direct browser uploads, 5 MB WebP / 10 MB PDF caps, no proxy |
| **Checks & Host** | `zod`, `server-only`, `vitest 5.1.2`, Vercel (`sin1`) + Netlify | Validation, secret isolation, unit tests, `ap-southeast-1` colocation |

**Boundaries:** Route Handlers `<= 60` LOC -> `src/lib/`; `src/components/` & non-test `src/lib/` `< 500` LOC.
- `src/proxy.ts`: Session refresh, route guards, PWA & `/reset-password` bypasses.
- `src/app/(auth)/`, `auth/callback/`: `/login`, `/signup`, `/onboarding`, `/forgot-password`, `/reset-password`, PKCE callback.
- `src/app/(workspace)/`: `/`, `/day/[date]`, `/feed`, `/upload`, `/review`, `/reports`, `/settings`, `/profile/[id]`, `/world`.
- `src/app/share/[token]/`, `offline/`, `api/`: Public SSR share (zero `anon` DB policies), offline fallback, slim APIs (`auth/*`, `daily-logs`, `weekly-reflections`, `uploads/presign`, `photos/*`, `documents/*`, `media/sign`, `feed/*`, `notifications`, `profile/*`, `share-links/*`, `workspace/*`, `cron/cleanup-orphans`).
- `src/components/`, `src/lib/`, `supabase/migrations/`: Domain UI, services (`r2` = Supabase Storage), additive SQL only.

## 3. Database Schema & RLS Contract (Supabase PostgreSQL)

Additive migrations only (`supabase/migrations/`); never run `db:wipe` or live `DROP TABLE`.

1. **`profiles`:** `id` (PK->`auth.users`), `full_name`, `avatar_url`, `headline` (`<= 80`), `bio` (`<= 300`), `school_name` (`<= 120`), `program_section` (`<= 80`), `student_id` (`<= 40`), `adviser_name` (`<= 100`), `role` (`'admin' | 'member'`), `ojt_start_date`, `required_hours` (`> 0`, default `486`), `ui_preferences jsonb`, `created_at`.
   - **Invite Gate:** Never auto-create `profiles` via `auth.users` trigger; insert only via `POST /api/auth/verify-invite` after code check (authed profile-less users -> `/onboarding`).
2. **`workspace_settings`** (`id = 1`): `workspace_name`, `invite_code_hash` (`scrypt`) + `invite_code_ciphertext`/`hint`/`updated_at`/`updated_by` (`invite_code_*` revoked from `authenticated`/`anon`), `timezone` (`'Asia/Manila'`), `default_required_hours`, `default_break_minutes` (`0..480`), `preset_tags text[]`, `organization_name`, `supervisor_name`, `accent_preset` (`cobalt|slate|emerald|amber|violet`), `updated_at`.
3. **`daily_logs`:** `id`, `user_id`, `log_date` (`Asia/Manila`), `time_in`, `time_out`, `break_minutes` (`0..480`), `rendered_hours` (`0..24`), `day_status` (`regular|wfh|holiday|leave|absent|suspended`), `summary`, `unique (user_id, log_date)`.
4. **`weekly_reflections`:** `id`, `user_id`, `iso_week_start`, `key_learnings` (`<= 3000`), `challenges` (`<= 2000`), `next_steps` (`<= 2000`), `unique (user_id, iso_week_start)`; member-read, own-write.
5. **`photos`:** `id`, `user_id`, `r2_key` (unique), `thumb_r2_key` (unique), `captured_at` (UTC `timestamptz`), `log_date` (`Asia/Manila`, joins `daily_logs` on `(user_id, log_date)`—no `daily_log_id` FK), `captured_hour` (`0..23`), `caption`, `tags text[]`, `width`, `height`, `size_bytes` (`<= 5 MB`), `mime_type` (`'image/webp'`), `status` (`'pending'|'approved'|'rejected'`), `reviewed_by`, `reviewed_at`, `rejection_reason`, `created_at`.
6. **`ojt_documents`:** `id`, `user_id`, `storage_key` (unique, `docs/{uid}/%`, immutable trigger), `title` (`<= 120`), `category` (`dtr|certificate|endorsement|moa|evaluation|other`), `file_name`, `size_bytes` (`<= 10 MB`), `mime_type` (`'application/pdf'`), `created_at`; own-or-admin RLS.
7. **`share_links`:** `id`, `token_hash` (unique SHA-256 hex of `>= 32`-char token; plaintext once), `created_by`, `label`, `scope_type` (`'intern'|'team'`), `target_user_id`, `date_from`, `date_to`, `expires_at`, `revoked_at`, `created_at`.
8. **Feed & Infra:** `feed_posts`, `feed_post_media`, `feed_reactions`, `feed_comments` (RLS visibility); admin-only `workspace_audit_logs`; service-role-only `private.rate_limit_buckets` + RPCs `check_rate_limit()`, `clear_rate_limit()`, `get_storage_usage_breakdown(p_photos_bucket, p_docs_bucket)`.

**Indexes, RLS & Rollout:**
- Indexes: `daily_logs(user_id, log_date desc)`, `weekly_reflections(user_id, iso_week_start desc)`, `photos(log_date desc, captured_hour asc)`, `photos(user_id, log_date desc, captured_hour asc)`, `photos gin(tags)`, `ojt_documents(user_id, created_at desc)`, `share_links(created_by|target_user_id)`, `workspace_audit_logs(created_at desc)`.
- **Zero-Recursion RLS:** Unexposed `private.is_workspace_member()` / `private.is_workspace_admin()` (`SECURITY DEFINER`, `SET search_path = ''`, `(select auth.uid())`). Zero `anon` table grants/policies.
- **`profiles` Hardening & Atomicity:** Column `GRANT UPDATE (full_name, avatar_url, headline, bio, school_name, program_section, student_id, adviser_name, ojt_start_date, required_hours, ui_preferences)` + `BEFORE UPDATE` triggers blocking non-`service_role` `role` edits & last-admin demotion; atomic RPCs for concurrent writes (`SKIP LOCKED` rate-limit pruning, atomic `ui_preferences` JSONB merge).
- **Ownership & Zero-Downtime:** `daily_logs`/`weekly_reflections` writes require `auth.uid() = user_id`; `photos` (`interns/{uid}/%`) & `ojt_documents` (`docs/{uid}/<uuid>.pdf` strict UUID regex) enforce prefixes + immutable triggers. Fail soft on PostgreSQL `42703`.

## 4. Storage & Direct Media Pipeline

- **Private Buckets (`public = false`):** `ojt-photos` (`5 MB` `image/webp`), `ojt-docs` (`10 MB` `application/pdf`). All reads use short-lived server-signed URLs.
- **Server-Generated Keys:** `interns/{uid}/{YYYY-MM}/{YYYY-MM-DD}/{uuid}[_thumb].webp`, `feed/{uid}/{YYYY-MM}/{uuid}[_thumb].webp`, `avatars/{uid}/{uuid}.webp` (256×256 WebP; Google `https://` via `resolveAvatarUrl`), `docs/{uid}/{uuid}.pdf`.
- **Direct Upload:** (1) Lazy `exifr` (`reviveValues: false`): honor `OffsetTimeOriginal`, else naive EXIF = **`Asia/Manila` (`+08:00`)**; fallback `?date`->`lastModified`->now; throw `UnsupportedImageFormatError` on undecodable `.heic`/`.heif`. (2) WebP compress (`1920px @ 0.82`, retry >5 MB; `480px @ 0.75` thumb). (3) `createSignedUploadUrl` -> direct upload (concurrency `3`) -> DB commit (cleanup Storage on DB fail).
- **Signed Reads & Lifecycle:** `presignPhotoReadBatch`/`POST /api/media/sign` chunk `createSignedUrls` (`3600s` TTL) by `100` keys w/ 30m LRU & timeouts (`/share/[token]` verifies active SHA-256 `token_hash` + scope/date bounds). Delete DB row before Storage & cache. Admin `/api/workspace/storage/prune-feed` (`30|60|90d`); daily `/api/cron/cleanup-orphans` (`0 3 * * *` UTC, constant-time `CRON_SECRET`, >24h orphans).

## 5. Timezone, Calendar & OJT Progress Rules

- **Single Source (`src/lib/time/`):** Serverless runs UTC—never naive `toISOString().slice(0, 10)` or `getHours()`. Store UTC `captured_at`; derive `log_date` (`YYYY-MM-DD`) & `captured_hour` (`0..23`) in **`Asia/Manila` (`UTC+08:00`)**.
- **ISO Weeks & `OJT Week #`:** Mon–Sun: `Math.floor(calendarDaysBetween(mondayOf(ojt_start_date), mondayOf(targetDate)) / 7) + 1`; pre-start = `Pre-OJT`. Month View/Reports filter by `log_date` month; Week View/Exports span Mon–Sun.
- **Rendered Hours:** Suggest `Math.max(0, ((time_out - time_in) - break_minutes) / 60)` unless manually overridden (preserve override w/ 1-tap `Recalculate`). `remaining_hours = Math.max(0, required_hours - SUM(rendered_hours))`.

## 6. Engineering Must-Haves, Performance, `/world` 3D & Multiplayer

### Core Disciplines
- **Never Ship Visuals Blind:** Passing `typecheck`/`test`/`build` never proves layout, mobile landscape, lighting, or 3D proportions. Render non-trivial UI/layout/3D edits in headless Playwright (desktop, mobile portrait/landscape `844×390`, 3D High + Potato) & inspect pixels; keep `0%` clipped whites & isometric sightlines clear of beams/wires.
- **Measure Honestly:** Report exact deltas (draw calls, tris, CPU ms, bundle) & state unbenchmarked limits (SwiftShader ≠ phone GPU FPS).
- **Couple-Safe Editing:** Update linked layers in one pass (`3D mesh <-> hitbox <-> station <-> test`; `SQL <-> RLS/GRANT <-> Zod <-> API <-> UI`); zero magic-number drift.
- **Realtime/Async Chaos Resilience:** Handle (1) **simultaneous starts** (`shouldAdoptRemoteLobby`), (2) **out-of-order events** via upsert/bootstrap (`createRemoteAvatarFromMove`, `reconcilePresenceState` syncing `activeShopId`/interior/`activeActivity`, `sendWorldEvent` default `allowSolo = true`), (3) **inter-tick edge clicks** (`latchFullCourtInput`), (4) **disconnects/unmounts** (`leave` broadcast, bot handoff, `pickNextHumanHost` + 60fps smoothing).
- **Zero-GC Hot Paths & O(1) Renders:** Zero per-frame allocations (`{}`, `[]`, `new Vector3`) in `rAF`/physics/collision (scratch structs, `SpatialHitboxGrid.resolveCircleMoveInto`, squared-distance broadphase in `vehicle-hitboxes.ts`). Ban `O(N×M)` `.filter()/.find()` inside React `.map()`—pre-index w/ `Map` + `useMemo`.
- **Lock Regressions & GPU Budgets:** Every non-trivial fix gets a deterministic Vitest test; lock batched 3D rigs/props w/ draw-call ceilings in `world-rendering.test.ts`.

### Web, SSR & Bandwidth Efficiency
- **Colocation & SSR:** Vercel `sin1` (`ap-southeast-1` DB); local `getClaims()` (`< 1 ms` JWKS) in `proxy.ts`/`session.ts` (`getUser()` for auth mutations only). `React.cache()`, narrow selects, `Promise.all`, cache low-churn reads (`getPublicWorkspaceSettings()` 60s w/ 2.5s timeout; `getWorkspaceStorageUsage()` 5m).
- **Minimal JS & Egress:** Zero `zod` or eager `@supabase/supabase-js` in client chunks; dynamic-import `three`, `exifr`, `fflate`, `@jsquash/webp`, heavy overlays. Thumb-first SSR (`480px`), lazy-sign `1920px` `fullUrl` on lightbox open (preload `<= index + 1`, skip on `Save-Data`/`2g`). Immutable `cacheControl: "31536000"`, `public/sw.js` caches `ojt-photos` `.webp` stripping `?token=` (max `300`, purge on sign-out, never `ojt-docs`), weak `ETag`/`304`, `staleTimes` (`30`/`180`), `optimizePackageImports: ["lucide-react"]`, streaming ZIP (`ZipPassThrough`), cleanup bitmaps/canvases/blobs in `finally`.
- **Next.js 16 & React 19 Hygiene:** Error boundaries `{ error: unknown; retry: () => void }`; `not-found.tsx` Server Component; bypass PWA manifest/icons & allow authed `/reset-password` in `proxy.ts`; avoid `setState` in `useEffect` (`useSyncExternalStore`/keyed state); omit deprecated `Permissions-Policy`.

### `/world` 3D & Graphics-Tier Invariants
- **Draw-Call-Zero Batching, Sculpting & Switching:** Route static districts/exteriors/shop shells through `optimizeStaticSubtree()` (`scene-optimizer.ts`) w/ `liveRoots`/`liveMaterials` + `matrixAutoUpdate = false`; instance repeated props (`InstancedMesh`, `frustumCulled = false`). Sculpt hero silhouettes (`softBox`, `turnedProfile`, `ExtrudeGeometry`, `bevelSegments <= 2`) without splitting batches: intentionally share `scene-optimizer.ts` quantized PBR tiers (`0.2` roughness / `0.25` metalness), use `MeshLambertMaterial` for diffuse matte surfaces (rubber/cloth/concrete/wood/plastic), set `castShadow = true` on primary hulls only (not sub-texel trim), and add sub-pivots to `liveRoots` only when animated (fold static AI `frontForkPivot` into `bodyPivot`). Keep `shadowMap.autoUpdate = false` w/ `updateDynamicSunShadow` (`12m` rebake) & `updateDistanceLod`. Hide extra lights (`visible = false`) on `potato` boot, dim via `intensity = 0` on live switches (no shader-recompile stalls); unified `AgXToneMapping`, rAF-deferred PMREM, Save Settings (`ui_preferences.worldRenderSettings`).
- **Single-Draw Signage, UV Atlases & Shared Texture Caches:** Prefer single-material `PlaneGeometry` faces on vertex-colored housings over multi-material `makeFrontSignBox` (2 unmergeable draws) on repeated/vehicle signs. UV-atlas + merge repeated low-poly opaque decals/signs (`0.002–0.003` UV inset against mipmap bleed); share scene-scoped procedural `CanvasTexture` caches (`VehicleSharedTextureCache`) instead of `createSoftRadialTexture()` per entity.
- **1:1 Proportions, Contact, Pure Anchors, Disposal & Audio:** Hitboxes only for 4-tier-visible geometry (no invisible Potato/Eco walls); kiosks `<= 1.70m`; pass `maxWidth` to `ctx.fillText()`. Account for `ExtrudeGeometry` `bevelSize`, `TorusGeometry` outer radius (`major + tube` flush at `y = 0`), & pole radii so grilles/tires/signs never sink or clip. Keep shared coordinate files (`*-anchors.ts`) pure data (zero runtime imports from `layout.ts`/`three-room.ts`/builders) to prevent circular ESM TDZ crashes. Detach shared-kit rigs (`rig.dispose()`) *before* `disposeObject3DTree()` so shared GPU buffers survive exits, sweeping `Mesh`, `InstancedMesh`, `LineSegments`, `Sprite`, `emissiveMap`. Lazy-init Web Audio / `AudioWorklet` on user gesture, gate DSP by tier, tear down on dismount/unmount.
- **4-Tier Scaling (`potato|eco|balanced|high`):** Gate `/world` UI/FX via `getWorldUiFxProfile(quality)`/`isLowQuality`/`isPotatoQuality`:
  - `potato`: solid scrims (no blur), no shadows/loops/particles/3D trails/sparks, instant transitions, 30 FPS cap.
  - `eco`: no blur, light shadows, fast 2D flights (`~230ms`), no glows/confetti, halved trails & sparks.
  - `balanced`: subtle `backdrop-blur-xs/sm`, curved flights + stagger + ambient tint, full 3D FX, no confetti.
  - `high`: full `backdrop-blur-md`, layered glows/shadows, spring motion, confetti/particles, full 3D FX.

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

- Never commit `.env*` or hardcode/echo secrets; never trust `getSession()` alone on server; constant-time invite (`scrypt` + `timingSafeEqual`) & `CRON_SECRET` checks; enforce `check_rate_limit()`.
- Enforce `import "server-only";` in all server-only modules (`supabase/admin`, `auth/session|invite|onboarding-service`, `workspace/*`, `share/share-service`, `photos/*`, `documents/document-service`, `feed/*-queries|*-service`, `notifications/notification-service`, `profile/profile-queries`, `timeline/*queries`, `reports/queries|weekly-reflection-service`, `world/world-queries`, `r2/*`).

## 8. UI/UX, Design System & Mobile/PWA Craft

Quiet Swiss utility (Linear / Things), mobile-first, light-first + dark + 5 `[data-accent]` presets (`cobalt`, `slate`, `emerald`, `amber`, `violet`). Hierarchy from typography, spacing, 1px hairlines—photos are the primary artifact.

| Token (`globals.css`) | Light | Dark | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-sidebar` / `--bg-canvas` | `#FAFAFA` / `#FFFFFF` | `#0B0B0D` / `#0F0F11` | Sidebar (`220px<->56px`) & canvas |
| `--bg-surface` / `--bg-input` | `#FFFFFF` / `#FFFFFF` | `#151518` / `#111114` | Modals, popovers, inputs |
| `--bg-subtle` / `--border-hairline` | `#F4F4F5` / `#E4E4E7` | `#1C1C20` / `#26262B` | Hover/active, skeletons, 1px dividers |
| `--ink-primary` / `--ink-muted` | `#111113` / `#6E6E77` | `#F4F4F5` / `#8F8F99` | Primary & secondary copy |
| `--accent` / `--status-success` / `--status-danger` | `#2563EB` / `#15803D` / `#DC2626` | `#3B82F6` / `#22C55E` / `#F87171` | CTAs, progress, completion, errors |

- **Typography & Craft:** `Plus Jakarta Sans` (`-0.02em` headings), `JetBrains Mono` + `tabular-nums` for numbers/dates/tokens, tight radii (`rounded-md`/`lg`), flat elevation (`--shadow-popover` overlays only), `120ms` compositor transitions. No decorative gradients, sparkles, emojis, filler subtitles, or dev jargon (`R2 key`, `RLS`, `blob`).
- **Capability-Gated Mobile/Landscape/PWA:** Gate hover/desktop controls by `[@media(hover:hover)_and_(pointer:fine)]` & short viewports by `max-height: 520px/540px` (never width-only `md:`—landscape phones trigger `md:`!). Hide workspace sidebar/dock in compact landscape on `/world`; `h-9`/`h-10` tap targets & `touch-action: manipulation`; block accidental PWA text selection/copy callouts on chrome/canvases while preserving inputs & `.select-text`.
- **Overlays, Kiosks, HUDs & Nav:** Portal `position: fixed` popovers out of `backdrop-filter` containers to `document.body`; portrait store kiosks (`StoreModalShell size="kiosk"`, `440px` width + compact landscape fallback); minimal active mini-game HUDs once play starts (live state + Pause/Menu + quick Exit, zero setup/guide clutter); allowlisted return sources or same-origin `router.back()` on shared detail routes.

## 9. Guardrails, Verification & Auto-Ship Workflow

- **Modularity & Pre-Splitting:** Pre-split pure helpers before editing files `>= 465` LOC (`src/components/` & non-test `src/lib/` `< 500` LOC; `src/app/api/**/route.ts` `<= 60` LOC). Strict TS (`noImplicitAny`, `noUncheckedIndexedAccess`, zero unchecked `any`), Zod API validation, Vitest coverage. Keep `GEMINI.md` invariants-only & `< 24,000` bytes.
- **Verification Gate (Windows PowerShell 5.1 — `;` + `$LASTEXITCODE`, never `&&`):**
  ```powershell
  rtk err npm run typecheck; if ($LASTEXITCODE -eq 0) { rtk err npm run test }; if ($LASTEXITCODE -eq 0) { rtk err npm run lint }; if ($LASTEXITCODE -eq 0) { rtk err npm run build }
  ```
  Verify `< 500` LOC (`-LiteralPath`), `<= 60` API LOC, & zero `zod`/eager `@supabase/supabase-js` client chunk leaks before shipping.
- **Project Release & Migration Autonomy (`it-ojt`):**
  - After verification passes on `it-ojt` edits, **automatically** stage explicit files (`git add -- <paths>`), create clean conventional commits, & push to `origin/main` (triggering Vercel & Netlify deploys). Keep `netlify.toml` pinned to `NODE_VERSION = "22"` w/ no uninstalled `[[plugins]]` blocks so Netlify's auto-managed Next.js Runtime v5 matches Vercel (`sin1`). Never run destructive git commands (`reset --hard`, `push --force`).
  - For new additive SQL under `supabase/migrations/`, **automatically** apply live to Supabase project `hrlwzbclsheotdkihalj` via Management API (`POST https://api.supabase.com/v1/projects/hrlwzbclsheotdkihalj/database/query`): acquire PAT via `request_secret` (`delivery: "file"`), send UTF-8 JSON (`[System.IO.File]::ReadAllText(...)` -> `ConvertTo-Json -Compress` -> `UTF8.GetBytes(...)`), & confirm new columns/constraints, `authenticated` `UPDATE` grants on `profiles` excluding `role`, `tables_without_rls = 0`, and `anon_table_grants = 0`.
