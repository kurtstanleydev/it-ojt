# GEMINI.md — IT OJT Documentation Workspace (`it-ojt`)

> Source of truth for architecture, data contracts, storage security, timezone handling, performance patterns, design tokens, and engineering guardrails for this project. Every feature, migration, and UI component must adhere to these rules.

---

## 1. Project Overview

**Purpose:** A private, mobile-first web application hosted on **Vercel** (with a free **Netlify** mirror) for IT OJT teammates to upload, organize, and report daily internship documentation photos alongside rendered OJT hours.

### Core Capabilities
- **Single Private Group Workspace:** Invite-code-gated access for OJT teammates (Email/Password or Google OAuth). First onboarded member automatically becomes `admin`. No multi-tenant workspace management.
- **Admin Workspace Customization:**
  - Admins customize Workspace Name, Organization / School Name, Supervisor Name, Default Required Hours, Default Break Minutes, Editorial Accent Palette (`cobalt`, `slate`, `emerald`, `amber`, `violet`), Preset Task Tags (up to 20), Team Member roles/targets (with last-admin demotion protection), and Team Invite Code rotation.
- **Per-Intern Logs + Shared Team Gallery:**
  - Each intern maintains their own daily logs, shift/rendered hours, configurable OJT start date, and required hour target (e.g., `486` or `500` hrs) with a live cumulative progress indicator (pinned in the desktop sidebar footer and mobile header strip).
  - Gallery supports toggling between **`My Docs`** and **`All Team`** with teammate and task-tag filters.
- **4-Level Timeline & Folder Explorer:**
  - **Month** (`YYYY-MM`) -> **Week** (Calendar Mon–Sun range + `OJT Week #` badge) -> **Day** (Daily Log card + rendered hours + summary) -> **Hour-of-Day** (hourly timeline buckets inside each Day view with native `<dialog>` gallery lightbox), plus a **Folders** toggle (`Month folders` -> `Day folders` -> `Pics & Notes`).
- **Admin Approval Gate for Official Docs:**
  - Non-admin photo uploads enter `status = 'pending'` until approved by a workspace admin on `/review` (admins auto-approve). Only `approved` photos appear in `All Team`, printable/ZIP Reports, and public supervisor Share Links. Uploaders always see their own `pending` / `rejected` photos (with optional admin rejection note and 1-tap `Edit & resubmit`).
- **Casual Team Feed (`/feed`):**
  - Full-width desktop 2-column social wall (`feed_posts`, `feed_post_media`, `feed_reactions`, `feed_comments`) with a sticky right context rail (snapshot, teammate contributor filter, recent photos mosaic, privacy guide). Supports free-form updates, multi-photo posts (up to 8, client-side WebP compressed under `feed/{userId}/{YYYY-MM}/`), post editing (text, privacy, custom `Asia/Manila` date/time, add/remove photos), post privacy (`team`, `admins`, `only_me` enforced in Postgres RLS), admin post pinning, reactions with explicit `DELETE` unreacting + "who reacted" list, and inline comment editing — completely isolated from official OJT docs, DTR reports, and supervisor share links.
- **Batch Upload & Auto-EXIF:**
  - Drag-and-drop / mobile picker batch uploads with bounded concurrency (`3`).
  - Automatically parses EXIF `DateTimeOriginal` (honoring `OffsetTimeOriginal`, defaulting to `Asia/Manila`) with manual date/time override, compresses to full + thumbnail WebP on the client, and supports per-photo captions, quick workspace preset tags, and batch tagging.
- **Supervisor Sharing & School Exports:**
  - **Revocable Read-Only Share Links:** Scoped to an individual intern or the whole team, with optional date range and expiration.
  - **Printable/PDF Summaries:** Clean `@media print` Weekly & Monthly DTR + Photo Appendix views with organization letterhead and Intern/Supervisor signature blocks (browser Print-to-PDF, no headless browser on serverless).
  - **ZIP Photo Downloads:** Client-side store-only ZIP archiving (`fflate`, `level: 0`) by Week or Month with structured folders.

---

## 2. Tech Stack & Infrastructure

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (`16.5.1`, App Router, React 19, TypeScript strict) | `src/proxy.ts` edge/request proxy, Server Components, streaming `loading.tsx` skeletons, Route Handlers for signed storage URLs & SSR share links |
| **Styling & UI** | Tailwind CSS v4 + shadcn/ui primitives + `lucide-react` | Layered editorial surface tokens, accessible primitives, zero bloat |
| **Theme & Accent** | `next-themes` (light-first + dark toggle) + `[data-accent]` presets | Soft architectural paper light default, velvet obsidian dark mode, 5 admin-selectable accent palettes |
| **Auth & Database** | Supabase (`@supabase/ssr`, PostgreSQL + RLS, ES256 JWKS) | Individual accounts, strict zero-recursion RLS, local cryptographic `getClaims()` JWT verification, indexed timeline queries |
| **Image Storage** | Supabase Storage (Private `ojt-photos` bucket) | 1 GB free tier (zero credit card required), ~3,500+ compressed WebP photos, direct browser signed uploads, bucket-enforced 5 MB / `image/webp` cap |
| **Client Media** | `exifr` (dynamically imported), Canvas/WebP compression, `fflate` (dynamically imported store-only ZIP) | Keeps heavy image/archive work off serverless functions and initial route bundles |
| **Validation & Safety** | `zod`, `server-only` | Strict runtime validation on all API routes and compile-time isolation of server secrets |
| **Testing** | `vitest` (v5, ESM config) | Unit tests for `Asia/Manila` timezone, EXIF fallback, OJT week math, cross-month slicing, storage keys, auth, share tokens, and ZIP paths |
| **Hosting & Cron** | Vercel (`sin1` Singapore) + Vercel Cron + Netlify mirror (`netlify.toml`) | Region-colocated with Supabase `ap-southeast-1` (~2ms DB RTT), daily orphan sweep cron, and zero-cost Netlify mirror for ISP Anycast resilience |

---

## 3. Repository & Folder Architecture

Organize code by functional domain. Keep Route Handlers slim (`< 60` lines) by delegating business logic to `src/lib/`. Keep UI components modular (`< 500` lines).

```text
src/
├── proxy.ts                     # Next.js 16 request proxy (session refresh + route guard)
├── app/
│   ├── layout.tsx               # Root fonts (Plus Jakarta Sans + JetBrains Mono) & ThemeProvider
│   ├── globals.css              # Layered surface tokens, 5 accent presets, motion curves, print rules
│   ├── (auth)/                  # /login, /signup, /onboarding (invite gate; force-dynamic)
│   ├── auth/callback/           # OAuth PKCE code exchange -> member redirect or /onboarding
│   ├── (workspace)/             # Authenticated app shell (collapsible sidebar + inset paper canvas)
│   │   ├── layout.tsx           # Parallelized auth + hours + settings shell loader
│   │   ├── loading.tsx          # Layout-matched streaming skeleton for Timeline
│   │   ├── page.tsx             # 4-level timeline (Month/Week/Day views)
│   │   ├── day/[date]/          # Day detail + Hour-of-day timeline + Daily Log form (+ loading.tsx)
│   │   ├── upload/              # Mobile-friendly batch EXIF/WebP uploader (+ loading.tsx)
│   │   ├── reports/             # Weekly/Monthly print-to-PDF & ZIP export center (+ loading.tsx)
│   │   └── settings/            # Tabbed Profile, Share Links, Workspace & Team console (+ loading.tsx)
│   ├── share/[token]/           # Public read-only supervisor/adviser view (SSR validated)
│   └── api/
│       ├── auth/verify-invite/  # Server-side invite check; sole creator of profiles rows
│       ├── auth/signout/        # Server-side cookie sign-out
│       ├── daily-logs/          # PUT upsert daily shift hours & summary
│       ├── uploads/presign/     # Issues short-lived Supabase Storage signed upload URLs
│       ├── photos/              # POST (server-validated commit) & [id] (PATCH/DELETE)
│       ├── media/sign/          # Batch-issues signed Storage read URLs (auth or share token)
│       ├── profile/             # PATCH self profile (name, OJT start date, required hours)
│       ├── share-links/         # GET/POST share links & [id]/DELETE revocation
│       ├── workspace/           # Admin APIs: settings (PATCH), invite-code (POST), members/[id] (PATCH)
│       └── cron/cleanup-orphans/# Daily CRON_SECRET-protected storage orphan sweep
├── components/
│   ├── ui/                      # Primitives (button, input, label — no domain logic)
│   ├── layout/                  # WorkspaceNav (collapsible sidebar + mobile bottom bar), ThemeProvider, ThemeToggle
│   ├── auth/                    # LoginForm, SignupForm, OnboardingForm, GoogleAuthButton
│   ├── timeline/                # ScopeToolbar, WeekGroup, DayCard, HourTimeline, PhotoLightbox
│   ├── daily-log/               # DailyLogForm, HoursProgressBar
│   ├── upload/                  # UploadDropzone, BatchUploader, UploadItemCard
│   ├── settings/                # SettingsTabs, ProfileSettingsForm, WorkspaceCustomizationForm, TeamMembersManager, InviteCodeManager
│   ├── share/                   # ShareLinkManager, ReadOnlyBanner, SharedGallery
│   └── export/                  # ReportControls, PrintableReport, ZipDownloadButton
├── lib/
│   ├── env.ts                   # Lazy Zod-validated public & server env accessors
│   ├── auth/                    # session.ts (React.cache + getClaims), invite.ts (scrypt), onboarding-service.ts, redirects.ts
│   ├── supabase/                # client.ts, server.ts (React.cache), proxy.ts, admin.ts (server-only)
│   ├── r2/                      # Storage helpers targeting Supabase Storage `ojt-photos` (keys.ts, presign.ts, delete.ts — legacy folder name kept for stability; all server-only)
│   ├── photos/                  # photo-service.ts, media-sign-service.ts, orphan-cleanup.ts
│   ├── timeline/                # grouping.ts (pure Month/Week/Hour math), queries.ts (server-only)
│   ├── reports/                 # queries.ts (Weekly/Monthly report loader)
│   ├── share/                   # tokens.ts (SHA-256), share-service.ts (SSR supervisor loader)
│   ├── workspace/               # settings.ts (60s cross-request cache + 2.5s timeout + admin mutations)
│   ├── time/                    # Asia/Manila timezone helpers, ISO week & OJT Week # math + tests
│   ├── media/                   # exif.ts, compress-webp.ts, zip-builder.ts (fflate)
│   └── validators/              # Zod schemas (auth, daily-log, media, settings)
└── types/                       # database.types.ts & domain interfaces
supabase/
└── migrations/                  # Additive, timestamped SQL migrations only
```

---

## 4. Database Schema & RLS Contract (Supabase PostgreSQL)

All schema changes must be additive SQL migrations under `supabase/migrations/`. Never run destructive database wipes (`db:wipe`, `DROP TABLE` on live data).

> **Operational Note:** Supabase free-tier projects pause after ~7 days of inactivity. The daily orphan-cleanup cron keeps the project active during OJT; export/archive backups once OJT concludes.

### Core Tables
1. **`profiles`**
   - `id uuid primary key references auth.users(id) on delete cascade`
   - `full_name text not null`
   - `avatar_url text`
   - `role text not null default 'member' check (role in ('admin', 'member'))`
   - `ojt_start_date date` (used for per-intern `OJT Week #`)
   - `required_hours numeric(6,2) not null default 486.00 check (required_hours > 0)`
   - `created_at timestamptz not null default now()`
   - **Invite Gate Invariant:** Never create a `profiles` row automatically via an `auth.users` signup trigger. Both Email/Password and Google OAuth signups land in auth without a `profiles` row until `/api/auth/verify-invite` validates the invite code and inserts the row. Any authenticated user lacking a `profiles` row is redirected to `/onboarding`.
2. **`workspace_settings`** (singleton row, `id int primary key default 1 check (id = 1)`)
   - `workspace_name text not null default 'IT OJT Documentation'`
   - `invite_code_hash text not null` (salted `scrypt` hash; column `SELECT` revoked from `authenticated`/`anon`)
   - `timezone text not null default 'Asia/Manila'` (single workspace timezone source of truth)
   - `default_required_hours numeric(6,2) not null default 486.00`
   - `default_break_minutes smallint not null default 60 check (default_break_minutes >= 0 and default_break_minutes <= 480)`
   - `preset_tags text[] not null default array['Development', 'Testing', 'Documentation', 'Meeting', 'Support']`
   - `organization_name text not null default ''`
   - `supervisor_name text not null default ''`
   - `accent_preset text not null default 'cobalt' check (accent_preset in ('cobalt', 'slate', 'emerald', 'amber', 'violet'))`
   - `updated_at timestamptz not null default now()`
3. **`daily_logs`**
   - `id uuid primary key default gen_random_uuid()`
   - `user_id uuid not null references profiles(id) on delete cascade`
   - `log_date date not null` (local `Asia/Manila` date)
   - `time_in time`
   - `time_out time`
   - `break_minutes smallint not null default 60 check (break_minutes >= 0 and break_minutes <= 480)`
   - `rendered_hours numeric(4,2) not null default 0 check (rendered_hours >= 0 and rendered_hours <= 24)`
   - `summary text not null default ''`
   - `created_at timestamptz not null default now()`
   - `updated_at timestamptz not null default now()`
   - `unique (user_id, log_date)`
4. **`photos`**
   - `id uuid primary key default gen_random_uuid()`
   - `user_id uuid not null references profiles(id) on delete cascade`
   - `r2_key text not null unique` (storage object path inside private `ojt-photos` bucket; column name kept stable across migrations)
   - `thumb_r2_key text not null unique` (thumbnail storage object path inside `ojt-photos`)
   - `captured_at timestamptz not null` (UTC instant derived from EXIF or manual override)
   - `log_date date not null` (derived in workspace timezone `Asia/Manila`; natural join key to `daily_logs` via `(user_id, log_date)`—do **not** store a redundant `daily_log_id` FK)
   - `captured_hour smallint not null check (captured_hour between 0 and 23)` (derived in workspace timezone)
   - `caption text not null default ''`
   - `tags text[] not null default '{}'`
   - `width int`
   - `height int`
   - `size_bytes int not null check (size_bytes > 0 and size_bytes <= 5242880)`
   - `mime_type text not null default 'image/webp' check (mime_type = 'image/webp')`
   - `created_at timestamptz not null default now()`
5. **`share_links`**
   - `id uuid primary key default gen_random_uuid()`
   - `token_hash text not null unique` (SHA-256 hex digest of a cryptographically random URL-safe token >= 32 chars; plaintext token is displayed **once** upon creation and never persisted)
   - `created_by uuid not null references profiles(id) on delete cascade`
   - `label text not null`
   - `scope_type text not null check (scope_type in ('intern', 'team'))`
   - `target_user_id uuid references profiles(id) on delete cascade` (required when `scope_type = 'intern'`)
   - `date_from date`
   - `date_to date`
   - `expires_at timestamptz`
   - `revoked_at timestamptz`
   - `created_at timestamptz not null default now()`

### Indexing & RLS Rules
- **Required Indexes:**
  - `daily_logs(user_id, log_date desc)`
  - `photos(log_date desc, captured_hour asc)`
  - `photos(user_id, log_date desc, captured_hour asc)`
  - `photos using gin(tags)`
  - `share_links(created_by)` and `share_links(target_user_id)`
- **Zero-Recursion RLS Enabled on Every Table:**
  - Use unexposed `private` schema helpers `private.is_workspace_member()` and `private.is_workspace_admin()` (`SECURITY DEFINER`, `SET search_path = ''`, reading `(select auth.uid())`).
  - **Workspace Membership Check:** Authenticated users whose `auth.uid()` exists in `profiles` may `SELECT` across `profiles`, `daily_logs`, and `photos` (powering `All Team`). Signed-in users without a `profiles` row get zero workspace read/write access.
  - **`profiles` Privilege Hardening:** Members update only their own row (`auth.uid() = id`) and **must never modify `role`**. Enforced via column-level grants (`REVOKE UPDATE ON profiles FROM authenticated; GRANT UPDATE (full_name, avatar_url, ojt_start_date, required_hours) ON profiles TO authenticated;`) plus a `BEFORE UPDATE` trigger rejecting `role` changes outside `service_role`. Admin member-role updates go through `PATCH /api/workspace/members/[id]` with a last-admin demotion guard.
  - **`daily_logs` Mutations:** `INSERT`, `UPDATE`, `DELETE` restricted strictly to `auth.uid() = user_id`.
  - **`photos` Mutations & Key Anti-Spoofing:** `INSERT` restricted to `auth.uid() = user_id AND r2_key LIKE 'interns/' || auth.uid() || '/%' AND thumb_r2_key LIKE 'interns/' || auth.uid() || '/%'`. All photo inserts go through `POST /api/photos`, which validates paired key ownership server-side. `UPDATE` and `DELETE` restricted to `auth.uid() = user_id`; a `BEFORE UPDATE` trigger keeps `r2_key` and `thumb_r2_key` immutable.
  - **`workspace_settings`:** Public columns readable by workspace members; `invite_code_hash` column revoked from `authenticated`/`anon` and only accessed via `service_role` in `/api/auth/verify-invite` and `/api/workspace/invite-code`.
  - **`share_links`:** Zero `anon` policies anywhere. `/share/[token]` hashes the incoming token (`SHA-256`), validates scope/expiry/revocation server-side, and fetches scoped data via `admin.ts`.

---

## 5. Supabase Storage & Media Pipeline

### Bucket Privacy & Object Key Convention
- **Private Bucket Only (`ojt-photos`):** `public = false`, bucket-enforced `5 MB` file size limit and `image/webp` allowed MIME type. Every image read requires a short-lived server-signed URL.
- **Deterministic Keys:**
  - Full WebP: `interns/{user_id}/{YYYY-MM}/{YYYY-MM-DD}/{photo_uuid}.webp`
  - Thumbnail WebP: `interns/{user_id}/{YYYY-MM}/{YYYY-MM-DD}/{photo_uuid}_thumb.webp`
  - Keys are always generated server-side inside `/api/uploads/presign`; never trust client-provided object keys.

### Direct Browser Upload Pipeline (Zero Serverless Body Bottleneck)
1. **Client Prep & EXIF:**
   - Dynamically import `exifr` on file selection and extract EXIF `DateTimeOriginal` and `OffsetTimeOriginal` (`reviveValues: false`).
   - **EXIF Timezone Rule:** If `OffsetTimeOriginal` is present, combine it with `DateTimeOriginal`. If absent (typical for phone cameras), explicitly interpret the naive EXIF wall-clock timestamp as **`Asia/Manila` (`+08:00`)** before converting to UTC `timestamptz`. Fallback chain if EXIF is absent: URL `?date` override (when opened from a Day view) -> file `lastModified` -> current time. Let the intern confirm/edit date, hour, caption, and tags.
   - **HEIC Handling:** If a user selects `.heic`/`.heif` on a browser that cannot decode it via Canvas (e.g., desktop Chrome/Edge), reject that file cleanly with an actionable inline message (`UnsupportedImageFormatError`) explaining to export as JPEG or upload from iOS Photos. Never hang the queue.
2. **Client Compression:** Convert to two WebP variants in-browser:
   - Full: max edge `1920px`, quality `0.82` (with automatic lower-quality retry if >5 MB).
   - Thumbnail: max edge `480px`, quality `0.75`.
3. **Presign Request (`POST /api/uploads/presign`):**
   - Server verifies workspace membership, validates `fullSizeBytes <= 5 MB`, `thumbSizeBytes <= 1 MB`, and `mimeType === 'image/webp'`.
   - Generates `photoId` + deterministic keys and calls `admin.storage.from(bucket).createSignedUploadUrl(...)` in parallel for full and thumbnail objects.
4. **Direct Upload:** Browser calls `supabase.storage.from(bucket).uploadToSignedUrl(path, token, blob, { contentType: 'image/webp' })` in parallel straight to Supabase Storage (bounded batch concurrency `3`).
5. **Server-Validated Commit (`POST /api/photos`):**
   - Validates paired `r2Key`/`thumbR2Key` ownership (`interns/{user.id}/...`), computes `Asia/Manila` `log_date` & `captured_hour` server-side, and inserts into `photos`. If DB commit fails after Storage upload, immediately attempts Storage object deletion; any leftover objects from aborted tabs are removed by the daily cron.

### Signed Read Caching, Delete Ordering & Orphan Cleanup
- **Batched Cached Signed Reads (`presignPhotoReadBatch` & `POST /api/media/sign`):**
  - Issue signed URLs in batches (`createSignedUrls`, `3600s` TTL) chunked by `100` keys in parallel—never 1 HTTP request per image.
  - Maintain a warm server-side in-memory signed URL cache (`30 min` TTL, bounded LRU cap) so repeated page loads reuse identical signed URLs (enabling browser HTTP cache hits) and skip redundant Supabase Storage round-trips.
  - Fail soft with bounded timeout guards so transient storage latency never stalls SSR HTML rendering.
- **Share Token Enforcement:** When signing URLs for `/share/[token]`, verify the SHA-256 `token_hash` is active (not revoked, not expired) and confirm every requested `photo.id` falls inside the share link's `scope_type`, `target_user_id`, and `date_from`/`date_to` bounds before signing.
- **Delete Ordering (`DELETE /api/photos/[id]`):**
  1. Delete the Postgres `photos` row first (`user_id = auth.uid()`), immediately revoking gallery visibility and signed URL issuance.
  2. Delete both `r2_key` and `thumb_r2_key` from Supabase Storage and evict both keys from the in-memory signed URL cache.
  3. If Storage deletion fails, log the error with the keys; the daily orphan sweep removes them automatically.
- **Daily Orphan Cleanup (`GET /api/cron/cleanup-orphans`):**
  - Triggered once daily by Vercel Cron (`vercel.json`), authenticated with `Authorization: Bearer ${CRON_SECRET}` via constant-time comparison.
  - Paginates `admin.storage.from(bucket).listV2({ prefix: 'interns/' })` for objects older than `24 hours`, compares against `photos.r2_key` and `photos.thumb_r2_key` in Postgres, and removes unreferenced orphans.

---

## 6. Timezone, Calendar & OJT Progress Rules

- **Serverless Runs in UTC:** Never derive `log_date`, `captured_hour`, or display dates using naive `new Date().toISOString().slice(0, 10)` or `getHours()` on the server or client.
- **Single Source of Timezone Truth (`src/lib/time/`):**
  - Workspace timezone: **`Asia/Manila` (UTC+08:00)** from `workspace_settings.timezone`.
  - Store exact capture instants as UTC `timestamptz` (`captured_at`), and compute `log_date` (`YYYY-MM-DD`) and `captured_hour` (`0..23`) explicitly in `Asia/Manila`.
- **Week Grouping, `OJT Week #` & Cross-Month Boundaries:**
  - Calendar weeks run **Monday–Sunday** (ISO week).
  - Display both the OJT week badge and calendar span when `ojt_start_date` is set: e.g., `Dec 7–13, 2026` · `OJT Week 3`.
  - Formula: `weekNumber = Math.floor(calendarDaysBetween(mondayOf(ojt_start_date), mondayOf(targetDate)) / 7) + 1`. If `targetDate` is before `ojt_start_date`, show `Pre-OJT` instead of `Week 0` or negative numbers.
  - **Cross-Month Rule (e.g., Mon Nov 30 – Sun Dec 6):**
    - **Month View & Monthly Reports/Totals:** Strictly include dates whose `log_date` falls inside that calendar month (`Dec 1–31`) so monthly DTR hour sums never double-count or leak across months. Partial boundary weeks display their clipped span plus a `Full week` shortcut.
    - **Week View & Weekly Exports:** Always show the complete Mon–Sun ISO week (`Nov 30–Dec 6`).
- **Rendered Hours Calculation & Progress:**
  - `daily_logs` stores `time_in`, `time_out`, `break_minutes` (default from `workspace_settings.default_break_minutes`, initially `60`), and `rendered_hours`.
  - In `DailyLogForm`, automatically compute suggested `rendered_hours = Math.max(0, ((time_out - time_in) - break_minutes) / 60)` whenever shift/break inputs change unless the user has manually overridden `rendered_hours` (detecting existing saved overrides on load too, with one-tap `Recalculate`).
  - `total_rendered = SUM(daily_logs.rendered_hours)` per intern; `remaining_hours = Math.max(0, required_hours - total_rendered)`.

---

## 7. Performance, Latency & Hosting Constraints

- **Region Colocation:** Pin Vercel Functions to Singapore (`"regions": ["sin1"]` in `vercel.json`) to sit beside Supabase (`ap-southeast-1`, ~2ms DB RTT). Maintain `netlify.toml` for the free AWS Singapore mirror (`https://it-ojt.netlify.app`).
- **Zero-Waterfall Server Rendering:**
  - Use local asymmetric JWKS verification (`supabase.auth.getClaims()`, `< 1ms`, auto-refreshing expired tokens) in `src/lib/supabase/proxy.ts` and `src/lib/auth/session.ts` so module switching never waits on a remote Auth RTT.
  - Deduplicate per-request helpers (`createServerSupabaseClient`, `getAuthUserAndProfile`, `getWorkspaceMembers`, `getInternTotalRenderedHours`, `getPublicWorkspaceSettings`) with `React.cache()`.
  - Parallelize independent DB reads in `Promise.all`—especially in `(workspace)/layout.tsx` (fetch profile + total rendered hours + workspace settings concurrently once `claims.sub` is known).
  - Cache `getPublicWorkspaceSettings()` cross-request (`60s` TTL, invalidated immediately on admin writes) with a `2.5s` `AbortSignal.timeout` so unreachable/slow networks fail fast instead of hanging SSR.
- **Instant Client Navigation & Lean Bundles:**
  - Configure `experimental.staleTimes` (`dynamic: 30`, `static: 180`) and `optimizePackageImports: ["lucide-react"]` in `next.config.ts`.
  - Provide layout-matched `loading.tsx` streaming skeletons for every workspace route (`(workspace)`, `day/[date]`, `upload`, `reports`, `settings`), `prefetch={true}` + Next.js 16 `useLinkStatus()` indicators in navigation, and `useTransition()` pending feedback on filter changes.
  - Dynamically import `exifr` on file selection and `fflate` on ZIP download click.
- **No Server-Side Binary Proxying:**
  - Never accept image uploads or assemble ZIP files inside serverless functions.
  - **Client-Side ZIP Downloads (`src/lib/media/zip-builder.ts`):** Use `fflate` store-only mode (`level: 0`), batch-sign via `/api/media/sign` (100/batch), fetch with `5`-way bounded concurrency, and organize archive paths as `{YYYY-MM}/Week-{N}_{start}_to_{end}/{YYYY-MM-DD}/{HHmm}_{slug-or-id}.webp`.
- **Print-to-PDF Summaries (`/reports`):** Dedicated `@media print` layout (`break-inside: avoid`, clean monochrome-safe borders, hidden `.no-print` chrome).
- **Scheduled Maintenance (`vercel.json`):** Daily orphan cleanup cron (`0 3 * * *` UTC / 11:00 AM PHT).

---

## 8. Security & Environment Variables

### Required Environment Variables
```env
# Client-safe (Supabase public auth & RLS-protected queries)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_APP_URL=

# Server-only (NEVER prefix with NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_STORAGE_BUCKET=ojt-photos
CRON_SECRET=                       # Protects /api/cron/cleanup-orphans
WORKSPACE_INVITE_BOOTSTRAP_CODE=   # Used only to seed initial workspace_settings if empty
```

### Security Invariants
- Never commit `.env*` files or hardcode secrets.
- Add `import "server-only";` at the top of `src/lib/supabase/admin.ts`, `src/lib/auth/session.ts`, `src/lib/auth/invite.ts`, `src/lib/auth/onboarding-service.ts`, `src/lib/workspace/settings.ts`, `src/lib/share/share-service.ts`, `src/lib/photos/*`, `src/lib/feed/feed-queries.ts`, `src/lib/feed/feed-service.ts`, `src/lib/feed/feed-interactions-service.ts`, `src/lib/timeline/queries.ts`, `src/lib/timeline/folders-queries.ts`, `src/lib/reports/queries.ts`, and `src/lib/r2/*`.
- Always use `createServerClient` (`@supabase/ssr`) and validate JWTs cryptographically via `supabase.auth.getClaims()` (or `supabase.auth.getUser()` for auth mutations like `/api/auth/verify-invite` and `/auth/callback`)—never trust `getSession()` alone on the server.
- Validate invite codes on the server (`scrypt` + `timingSafeEqual`) before creating a user's `profiles` row; rotate invite codes without invalidating existing teammates.
- Reject unauthorized or out-of-scope photo IDs in `/api/media/sign`.
- Verify `CRON_SECRET` via constant-time comparison in `/api/cron/cleanup-orphans`.

---

## 9. UI/UX & Design System Tokens

**Direction:** Quiet Swiss utility (Linear / Things inspired), mobile-first responsive, light-first with dark mode toggle. Desktop features a flat, flush collapsible sidebar (`220px` <-> `56px`) separated by a single 1px hairline border from the full-bleed main workspace pane; mobile uses a slim hairline top bar and safe-area-padded 4-tab bottom navigation. Hierarchy comes from typography, spacing, and crisp 1px dividers—not stacked cards, drop shadows, or pill badges. Photos are the primary visual artifact.

### Cool-Neutral Surface & Color Tokens (`src/app/globals.css`)
| Token | Light Mode (Default) | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-sidebar` | `#FAFAFA` | `#0B0B0D` | Flush desktop sidebar rail |
| `--bg-canvas` | `#FFFFFF` | `#0F0F11` | Primary workspace canvas, auth form column |
| `--bg-surface` | `#FFFFFF` | `#151518` | Popovers, filter menus, modals/lightboxes |
| `--bg-input` | `#FFFFFF` | `#111114` | Form fields and selects |
| `--bg-subtle` | `#F4F4F5` | `#1C1C20` | Hover states, active toggle fills, placeholders |
| `--border-hairline` | `#E4E4E7` | `#26262B` | Crisp 1px architectural dividers and field borders |
| `--ink-primary` | `#111113` | `#F4F4F5` | Headings, primary copy, active tabs |
| `--ink-muted` | `#6E6E77` | `#8F8F99` | Timestamps, secondary metadata, captions |
| `--accent` | Preset (`#2563EB` Cobalt default) | Preset (`#3B82F6` Cobalt default) | Strictly reserved for primary CTA buttons, focus rings, progress bar fill, and thin 2px active indicators |
| `--accent-soft` | `color-mix(var(--accent) 8%, transparent)` | `color-mix(var(--accent) 14%, transparent)` | Drag-active highlight only |
| `--status-success` | `#15803D` | `#22C55E` | OJT target reached, upload/save complete |
| `--status-danger` | `#DC2626` | `#F87171` | Delete actions, revoked links, validation errors |

- **5 Admin-Selectable Accent Presets (`[data-accent]`):** `cobalt` (default), `slate`, `emerald`, `amber`, `violet` — tuned separately for light and dark contrast and applied with strict restraint (neutral ink everywhere outside primary actions, focus rings, progress fills, and 2px active markers).
- **Flat Hairline Elevation:** Zero card drop shadows or inset shell frames. Only floating popovers and modal dialogs use subtle `--shadow-popover`.

### Typography, Radii & Motion Restraint
- **Primary Font:** `Plus Jakarta Sans` (`--font-sans`) with tight display tracking (`-0.02em`) on page headings.
- **Mono Font:** `JetBrains Mono` (`--font-mono`) for hour buckets (`09:00`), dates, file sizes, and share tokens.
- **Tabular Numerals:** Apply `tabular-nums` on every hour count (`8.0h`), OJT progress counter (`214.5 / 486h`), and date column.
- **Tight Radii:** `6px` (`rounded-md`) for buttons, inputs, selects, and inline controls; `8px` (`rounded-lg`) for photo frames, modals, and popovers. Avoid pill badges (`rounded-full`) across UI chrome.
- **Touch Targets & Mobile Craft:** Uniform `h-9` mobile inline controls (`h-10`–`h-11` primary CTAs and lightbox thumb-zone actions), `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`, pointer-gated hover washes (`@media (hover: hover) and (pointer: fine)`), Apple-style saturated glassmorphism (`blur(20px) saturate(180%)`) on the mobile top header (with GPU-scaled 2px progress rail) and floating pill bottom dock (with GPU-sliding specular active lens and stroke-weighted 19px icons), bottom-sheet mobile filters, and zero-orphan smart mobile photo strips (`1 -> 16:9`, `2 -> 2-col 4:3`, `3+ -> 3-col square`).
- **Instant, Snappy Motion:** No route `page-enter` fade-ups, no list stagger delays, no hover card lifts, and no synthetic press scaling. Keep only fast `120ms` color/border/opacity transitions, native `<dialog>` opacity fade, and iOS-eased (`--ease-drawer`) mobile bottom-sheet slide-up.

### Strict Anti-Slop Visual Rules
- **No decorative gradients, sparkles, or greeting banners:** Ban multi-color gradient borders, glowing shadows, marketing bullets inside authenticated views, decorative icon boxes, and greeting fluff.
- **No decorative emojis:** Use `lucide-react` icons sparingly and only where they carry clear functional meaning.
- **Flat Hairline Architecture:** Organize feeds, queues, Day Detail inspector panes, Settings panels, and Share views with crisp 1px dividers (`divide-y divide-border`, `border-b border-border`) rather than nested boxes.
- **Photo-Forward Layout:** Keep photo thumbnails clean (subtle 1px border, `rounded-md`/`rounded-lg` frames, minimal timestamp overlay; full caption & EXIF editing in Day Detail or Lightbox).
- **Plain, Human Copy:** Use OJT domain terms (`Daily Log`, `Rendered`, `OJT Week 3`, `Share links`)—never expose internal terms (`R2 key`, `RLS`, `presigned URL`, `blob`) in user-facing UI.

---

## 10. Engineering Guardrails & Workflow

- **Modularity:** Keep components `< 500` lines and API handlers `< 60` lines. Split complex forms into focused child components.
- **Type Safety:** Strict TypeScript (`noImplicitAny`, `noUncheckedIndexedAccess`, zero unchecked `any`). Validate every external/API payload with Zod.
- **Unit Tests:** Maintain Vitest unit tests covering `src/lib/time/`, `src/lib/auth/`, `src/lib/r2/`, `src/lib/timeline/`, and `src/lib/export-share.test.ts`.
- **Error Handling:** Never swallow errors silently. Show actionable inline guidance on upload, clipboard, or network failure (e.g., retry individual failed photos without losing the rest of the batch).
- **Verification Gate:** Before considering any feature complete, run and verify:
  ```powershell
  npm run typecheck
  npm run test
  npm run lint
  npm run build
  ```
- **No Unsolicited Git / Destructive Ops:** Never run destructive wipes or git push/commit unless explicitly requested.
