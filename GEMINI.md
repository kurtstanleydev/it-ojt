# GEMINI.md — IT OJT Documentation Workspace (`it-ojt`)

> Source of truth for architecture, data contracts, storage security, timezone handling, design tokens, and engineering guardrails for this project. Every feature, migration, and UI component must adhere to these rules.

---

## 1. Project Overview

**Purpose:** A private, mobile-first web application hosted on **Vercel** for IT OJT teammates to upload, organize, and report daily internship documentation photos alongside rendered OJT hours.

### Core Capabilities (v1)
- **Single Private Group Workspace:** Invite-code-gated access for OJT teammates (Email/Password or Google OAuth). No multi-tenant workspace management.
- **Per-Intern Logs + Shared Team Gallery:**
  - Each intern maintains their own daily logs, shift/rendered hours, configurable OJT start date, and required hour target (e.g., `486` or `500` hrs) with a cumulative progress bar.
  - Gallery supports toggling between **`My Docs`** and **`All Team`** with a member filter.
- **4-Level Timeline Sorting:**
  - **Month** (`YYYY-MM`) -> **Week** (Calendar Mon–Sun range + `OJT Week #` badge) -> **Day** (Daily Log card + rendered hours + summary) -> **Hour-of-Day** (hourly timeline buckets inside each Day view).
- **Batch Upload & Auto-EXIF:**
  - Drag-and-drop / mobile picker batch uploads.
  - Automatically parses EXIF `DateTimeOriginal` (honoring `OffsetTimeOriginal`, defaulting to `Asia/Manila`) with manual override, compresses to WebP + thumbnail on the client, and supports per-photo captions and task tags.
- **Supervisor Sharing & School Exports:**
  - **Revocable Read-Only Share Links:** Scoped to an individual intern or the whole team, with optional date/week range and expiration.
  - **Printable/PDF Summaries:** Clean `@media print` Weekly & Monthly summary views (browser Print-to-PDF, no headless browser on Vercel).
  - **ZIP Photo Downloads:** Client-side ZIP archiving by Week or Month with structured folders.

---

## 2. Tech Stack & Infrastructure

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router, TypeScript strict) | Native Vercel deployment, Server Components, Route Handlers for R2 presigning & SSR share links |
| **Styling & UI** | Tailwind CSS + shadcn/ui + `lucide-react` | Consistent accessible primitives, responsive utilities, zero bloat |
| **Theme** | `next-themes` (light-first + dark toggle) | Editorial light default with clean optional dark mode |
| **Auth & Database** | Supabase (`@supabase/ssr`, PostgreSQL + RLS) | Individual accounts, strict Row Level Security, indexed timeline queries |
| **Image Storage** | Supabase Storage (Private `ojt-photos` bucket) | 1 GB free tier (zero credit card required), ~3,500+ compressed WebP photos, direct browser signed uploads, bucket-enforced 5 MB / WebP cap |
| **Client Media** | `exifr` (EXIF), Canvas/WebP compression, `fflate` (store-only ZIP) | Keeps heavy image/archive work off Vercel serverless functions |
| **Validation & Safety** | `zod`, `server-only` | Strict runtime validation on all API routes and compile-time isolation of server secrets |
| **Testing** | `vitest` | Unit tests for timezone, EXIF, OJT week, and cross-month boundary logic |
| **Hosting & Cron** | Vercel + Vercel Cron | Ephemeral serverless runtime (4.5 MB body cap) + daily R2 orphan sweep |

---

## 3. Repository & Folder Architecture

Organize code by functional domain. Keep Route Handlers and Server Actions slim (<50 lines) by delegating logic to `src/lib/`.

```text
src/
├── app/
│   ├── (auth)/                  # /login, /signup, /onboarding (invite gate), /auth/callback
│   ├── (workspace)/             # Authenticated app shell (requires existing profiles row)
│   │   ├── page.tsx             # Default timeline (Month/Week/Day views)
│   │   ├── day/[date]/          # Day detail + Hour-of-day timeline + Daily Log card
│   │   ├── upload/              # Mobile-friendly batch upload page/drawer entry
│   │   ├── reports/             # Weekly/Monthly print-to-PDF & ZIP export center
│   │   └── settings/            # Profile (OJT start date, target hrs), invite code, share links
│   ├── share/[token]/           # Public read-only supervisor/adviser view (SSR validated)
│   └── api/
│       ├── auth/verify-invite/  # Server-side invite check; sole creator of profiles rows
│       ├── uploads/presign/     # Issues short-lived R2 PUT URLs bound to ContentLength & WebP
│       ├── photos/              # POST (server-validated metadata commit) & [id]/DELETE
│       ├── media/sign/          # Batch-issues cache-friendly R2 GET URLs (auth or share token)
│       └── cron/cleanup-orphans/# Daily CRON_SECRET-protected R2 orphan object sweep
├── components/
│   ├── ui/                      # shadcn/ui primitives (do not mix domain logic here)
│   ├── layout/                  # App shell, mobile bottom nav, theme toggle, scope switcher
│   ├── timeline/                # MonthGrid, WeekGroup, DayCard, HourTimeline, Lightbox
│   ├── daily-log/               # DailyLogForm, HoursProgressBar, ShiftBadge
│   ├── upload/                  # Dropzone, ExifReviewList, CompressionQueue
│   ├── share/                   # ShareLinkManager, ReadOnlyBanner
│   └── export/                  # PrintableReport, ZipDownloadButton
├── lib/
│   ├── supabase/                # client.ts, server.ts, middleware.ts, admin.ts (server-only)
│   ├── r2/                      # client.ts, keys.ts, presign.ts, delete.ts (all server-only)
│   ├── time/                    # Asia/Manila timezone helpers, ISO week & OJT Week # math + tests
│   ├── media/                   # exif.ts, compress-webp.ts, zip-builder.ts (fflate)
│   └── validators/              # Zod schemas for logs, photos, uploads, share links
└── types/                       # database.types.ts (generated) & domain interfaces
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
   - `invite_code_hash text not null` (SHA-256 / scrypt hash; never exposed to client queries)
   - `timezone text not null default 'Asia/Manila'` (single workspace timezone source of truth)
   - `default_required_hours numeric(6,2) not null default 486.00`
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
   - `r2_key text not null unique`
   - `thumb_r2_key text not null unique`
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
- **RLS Enabled on Every Table:**
  - **Workspace Membership Check:** Authenticated users whose `auth.uid()` exists in `profiles` may `SELECT` across `profiles`, `daily_logs`, and `photos` (to power `All Team` view). Signed-in users without a `profiles` row get zero workspace read/write access.
  - **`profiles` Privilege Hardening:** Members may update only their own row (`auth.uid() = id`) and **must never modify `role`**. Enforce defense-in-depth with both column-level privileges (`REVOKE UPDATE ON profiles FROM authenticated; GRANT UPDATE (full_name, avatar_url, ojt_start_date, required_hours) ON profiles TO authenticated;`) and a `BEFORE UPDATE` trigger rejecting any `role` change unless executed by `service_role`.
  - **`daily_logs` Mutations:** `INSERT`, `UPDATE`, `DELETE` restricted strictly to `auth.uid() = user_id`.
  - **`photos` Mutations & Key Anti-Spoofing:** `INSERT` restricted to `auth.uid() = user_id AND r2_key LIKE 'interns/' || auth.uid() || '/%' AND thumb_r2_key LIKE 'interns/' || auth.uid() || '/%'`. All photo inserts go through `POST /api/photos`, which validates the key format and ownership server-side. `UPDATE` and `DELETE` restricted to `auth.uid() = user_id` (keys are immutable after insert).
  - **`workspace_settings`:** Admin-only mutations; `invite_code_hash` never exposed to client queries (verified only via `/api/auth/verify-invite` using `SUPABASE_SERVICE_ROLE_KEY`).
  - **`share_links`:** Members create/revoke their own links; admins can revoke any link. **Never** open `anon` `SELECT` policies on `photos` or `daily_logs`—`/share/[token]` hashes the incoming token (`SHA-256`), validates scope/expiry/revocation server-side, and fetches scoped data via `admin.ts`.

---

## 5. Cloudflare R2 Storage & Media Pipeline

### Bucket Privacy & Object Key Convention
- **Private Bucket Only:** Disable `r2.dev` public URLs and public custom domains. Every image read requires a short-lived server-signed URL.
- **Deterministic Keys:**
  - Full WebP: `interns/{user_id}/{YYYY-MM}/{YYYY-MM-DD}/{photo_uuid}.webp`
  - Thumbnail WebP: `interns/{user_id}/{YYYY-MM}/{YYYY-MM-DD}/{photo_uuid}_thumb.webp`
  - Keys are always generated server-side inside `/api/uploads/presign`; never trust client-provided object keys.

### Direct Browser Upload Pipeline (Zero Vercel Body Bottleneck)
1. **Client Prep & EXIF:**
   - Extract EXIF `DateTimeOriginal` and `OffsetTimeOriginal` via `exifr`.
   - **EXIF Timezone Rule:** If `OffsetTimeOriginal` is present, combine it with `DateTimeOriginal`. If absent (typical for phone cameras), explicitly interpret the naive EXIF wall-clock timestamp as **`Asia/Manila` (`+08:00`)** before converting to UTC `timestamptz`. Fallback chain if EXIF is absent: file `lastModified` -> current time. Let the intern confirm/edit date, hour, caption, and tags.
   - **HEIC Handling:** If a user selects `.heic`/`.heif` on a browser that cannot decode it via Canvas (e.g., desktop Chrome/Edge), reject that file cleanly with an actionable inline message explaining to export/shoot as JPEG or upload from iOS Photos (which auto-converts). Do not silently fail or hang the queue.
2. **Client Compression:** Convert to two WebP variants in-browser:
   - Full: max edge `1920px`, quality `0.82` (~200–400 KB typical).
   - Thumbnail: max edge `480px`, quality `0.75` (~25–50 KB typical).
3. **Presign Request (`POST /api/uploads/presign`):**
   - Server verifies Supabase auth + active `profiles` row, validates `full_size_bytes <= 5 * 1024 * 1024`, `thumb_size_bytes <= 1 * 1024 * 1024`, and `mime_type === 'image/webp'`.
   - Generates `photo_uuid` + deterministic keys and signs both `PutObjectCommand` URLs (`5 min` TTL) with explicit **`ContentLength`** and **`ContentType: 'image/webp'`** so R2 rejects any payload that exceeds or mismatches the signed byte length or MIME type.
4. **Direct Upload:** Browser `PUT`s full and thumbnail blobs straight to R2 with exact `Content-Type: image/webp`.
5. **Server-Validated Commit (`POST /api/photos`):**
   - Commit `photos` metadata through `POST /api/photos` (verifies `r2_key`/`thumb_r2_key` belong to `interns/{user.id}/...`), and upsert `daily_logs` if daily hours/summary changed. If DB commit fails after R2 upload, attempt immediate R2 key deletion; any leftover objects from aborted tabs are cleaned by the daily cron.

### Read Caching, Delete Ordering & Orphan Cleanup
- **Batched Cache-Friendly Signed Reads (`POST /api/media/sign`):**
  - Issue presigned `GET` URLs in batches per loaded Day/Week/Month page—never 1 HTTP request per image.
  - **SigV4 Browser Caching:** Floor `signingDate` down to the nearest **15-minute UTC boundary** (`:00`, `:15`, `:30`, `:45`) with a fixed **`60 min` (`3600s`) TTL** so `X-Amz-Date` and `X-Amz-Signature` stay deterministic across reloads and allow browser HTTP caching.
- **Share Token Enforcement:** When signing URLs for `/share/[token]`, verify the SHA-256 `token_hash` is active (not revoked, not expired) and confirm every requested `photo.id` falls inside the share link's `scope_type`, `target_user_id`, and `date_from`/`date_to` bounds before signing.
- **Delete Ordering (`DELETE /api/photos/[id]`):**
  - Cross-store deletes (Postgres + R2) cannot be ACID-atomic. Follow strict ordering:
    1. Delete the Postgres `photos` row first (checking `user_id = auth.uid()`), immediately revoking gallery visibility and signed URL issuance.
    2. Delete both `r2_key` and `thumb_r2_key` from R2.
    3. If R2 deletion fails, log the error with the keys; the daily orphan sweep removes them automatically.
- **Daily Orphan Cleanup (`GET /api/cron/cleanup-orphans`):**
  - Triggered once daily by Vercel Cron (`vercel.json`), authenticated with `Authorization: Bearer ${CRON_SECRET}`.
  - Lists R2 objects under `interns/` whose `LastModified` is older than `24 hours`, compares against `photos.r2_key` and `photos.thumb_r2_key` in Postgres, and deletes unreferenced orphans.
- **R2 Bucket CORS:** Must allow `PUT`, `GET`, `HEAD` with `Content-Type` header from `http://localhost:3000` and the deployed Vercel domain(s) (required for direct browser uploads and client-side ZIP downloads).

---

## 6. Timezone, Calendar & OJT Progress Rules

- **Vercel Runs in UTC:** Never derive `log_date` or `captured_hour` using naive `new Date().toISOString().slice(0, 10)` or `getHours()` on the server.
- **Single Source of Timezone Truth (`src/lib/time/`):**
  - Workspace timezone: **`Asia/Manila` (UTC+08:00)** from `workspace_settings.timezone`.
  - Store exact capture instants as UTC `timestamptz` (`captured_at`), and compute `log_date` (`YYYY-MM-DD`) and `captured_hour` (`0..23`) explicitly in `Asia/Manila`.
- **Week Grouping, `OJT Week #` & Cross-Month Boundaries:**
  - Calendar weeks run **Monday–Sunday** (ISO week).
  - Display both the OJT week badge and calendar span when `ojt_start_date` is set: e.g., `Week 3 · Dec 7–13, 2026`.
  - Formula: `weekNumber = Math.floor(calendarDaysBetween(mondayOf(ojt_start_date), mondayOf(targetDate)) / 7) + 1`. If `targetDate` is before `ojt_start_date`, show `Pre-OJT` instead of `Week 0` or negative numbers.
  - **Cross-Month Rule (e.g., Mon Nov 30 – Sun Dec 6):**
    - **Month View & Monthly Reports/Totals:** Strictly include dates whose `log_date` falls inside that calendar month (`Dec 1–31`) so monthly DTR hour sums never double-count or leak across months. Partial boundary weeks display their clipped span (e.g., `Week 3 · Dec 1–6`).
    - **Week View & Weekly Exports:** Always show the complete Mon–Sun ISO week (`Nov 30–Dec 6`).
- **Rendered Hours Calculation & Progress:**
  - `daily_logs` stores `time_in`, `time_out`, `break_minutes` (default `60`), and `rendered_hours`.
  - In the Daily Log form, automatically compute suggested `rendered_hours = Math.max(0, ((time_out - time_in) - break_minutes) / 60)` whenever shift/break inputs change, while keeping `rendered_hours` **manually editable** for half-days, fieldwork, or overtime.
  - `total_rendered = SUM(daily_logs.rendered_hours)` per intern; `remaining_hours = Math.max(0, required_hours - total_rendered)`.

---

## 7. Vercel Serverless & Export Constraints

- **No Server-Side Binary Proxying:** Never accept image uploads or assemble ZIP files inside Vercel Functions (4.5 MB payload cap & serverless memory/timeout limits).
- **Client-Side ZIP Downloads (`src/lib/media/zip-builder.ts`):**
  - Use **`fflate`** with store-only mode (`level: 0`) since WebP files are already compressed (avoids wasting mobile CPU/battery).
  - Request batched signed `GET` URLs for the selected Week/Month, fetch in bounded concurrency batches (max `4–6` concurrent requests) with visible progress, and organize archive paths cleanly: `{YYYY-MM}/Week-{N}_{start}_to_{end}/{YYYY-MM-DD}/{HHmm}_{slug-or-id}.webp`.
- **Print-to-PDF Summaries (`/reports`):**
  - Dedicated print layout styled with `@media print` (`break-inside: avoid` on daily cards, clean page headers, hidden navigation chrome, monochrome-safe borders).
- **Scheduled Maintenance (`vercel.json`):**
  - Schedule daily orphan cleanup cron (`0 3 * * *` UTC / 11:00 AM PHT) within Vercel Hobby limits.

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
- Add `import 'server-only';` at the top of `src/lib/supabase/admin.ts` and all files in `src/lib/r2/`.
- Always use `createServerClient` (`@supabase/ssr`) and validate auth via `supabase.auth.getUser()` (never trust `getSession()` alone on the server).
- Validate invite codes on the server before creating a user's `profiles` row; rotate invite codes without invalidating existing teammates.
- Reject unauthorized or out-of-scope photo IDs in `/api/media/sign`.
- Verify `CRON_SECRET` via constant-time comparison in `/api/cron/cleanup-orphans`.

---

## 9. UI/UX & Design System Tokens

**Direction:** Mobile-first responsive, clean editorial, light-first workspace with optional dark mode toggle. Photos are the primary visual artifact—UI chrome must stay crisp, calm, and secondary.

### Color Palette (CSS Variables / Tailwind)
| Token | Light Mode (Default) | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FAFAF9` (Stone 50) | `#09090B` (Zinc 950) | Page background |
| `--bg-surface` | `#FFFFFF` | `#121215` | Cards, drawers, modals, daily log containers |
| `--bg-subtle` | `#F4F4F5` (Zinc 100) | `#1C1C21` | Hover states, photo placeholders, tag pills |
| `--border-hairline` | `#E4E4E7` (Zinc 200) | `#27272A` (Zinc 800) | 1px crisp dividers & card outlines |
| `--ink-primary` | `#18181B` (Zinc 900) | `#FAFAFA` (Zinc 50) | Headings, primary copy, active tabs |
| `--ink-muted` | `#52525B` (Zinc 600) | `#A1A1AA` (Zinc 400) | Timestamps, secondary metadata, captions |
| `--accent` | `#1D4ED8` (Blue 700) | `#3B82F6` (Blue 500) | Primary buttons, active timeline filter, progress bar |
| `--status-success` | `#15803D` | `#22C55E` | OJT target reached, upload complete |
| `--status-danger` | `#B91C1C` | `#EF4444` | Delete actions, revoked links, validation errors |

### Typography & Spacing
- **Primary Font:** `Plus Jakarta Sans` or `Inter` (clean geometric sans).
- **Mono Font:** `JetBrains Mono` for hour buckets (`09:00`), exact timestamps, and share tokens.
- **Tabular Numerals:** Apply `tabular-nums` on every hour count (`8.0 hrs`), OJT progress counter (`214.5 / 486 hrs`), and date column.
- **Touch Targets:** Minimum `44x44px` tap targets on mobile controls, bottom nav, upload triggers, and lightbox controls.

### Strict Anti-Slop Visual Rules
- **No decorative gradients:** Ban multi-color gradient borders, gradient card stripes, and glowing neon shadows.
- **No decorative emojis:** Use `lucide-react` icons exclusively across navigation, buttons, alerts, and empty states.
- **Photo-Forward Layout:** Keep photo thumbnails clean (subtle 1px border, consistent radius `rounded-lg`, minimal hover/bottom timestamp pill; full caption & EXIF details in Day view or Lightbox).
- **Plain, Human Copy:** Use OJT domain terms (`Daily Log`, `Hours Rendered`, `OJT Week 3`, `Share Link`)—never expose internal terms (`R2 key`, `RLS`, `presigned URL`, `blob`) in user-facing UI.

---

## 10. Engineering Guardrails & Workflow

- **Modularity:** Keep components `< 500` lines and API handlers `< 50` lines. Split complex forms (Daily Log + Batch Uploader) into focused child components.
- **Type Safety:** Strict TypeScript (`noImplicitAny`, zero unchecked `any`). Validate every external/API payload with Zod.
- **Unit Tests:** Maintain Vitest unit tests covering `src/lib/time/` (Asia/Manila `log_date`/`captured_hour` derivation, EXIF `OffsetTimeOriginal` fallback, `OJT Week #` math, and cross-month boundary slicing).
- **Error Handling:** Never swallow errors silently. Show actionable toast/inline guidance on upload or network failure (e.g., retry individual failed photos without losing the rest of the batch).
- **Verification Gate:** Define `"typecheck": "tsc --noEmit"` and `"test": "vitest run"` in `package.json`. Before considering any feature complete, run and verify:
  ```powershell
  npm run typecheck
  npm run test
  npm run lint
  npm run build
  ```
- **No Unsolicited Git / Destructive Ops:** Never run destructive wipes or git push/commit unless explicitly requested.
