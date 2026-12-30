<div align="center">

<img src="public/images/world-arrival-island.webp" alt="IT OJT 3D Philippine Island World" width="840" />

<h1>IT OJT Workspace &amp; 3D Philippine Island</h1>

<p><strong>A private mobile-first practicum documentation platform paired with a lazy-loaded multiplayer Three.js Philippine city.</strong></p>

<p>
  <a href="https://it-ojt.vercel.app"><strong>Live App</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#part-i--ojt-documentation-workspace">Workspace Modules</a>
  &nbsp;&middot;&nbsp;
  <a href="#part-ii--world-multiplayer-3d-philippine-island">3D Island</a>
  &nbsp;&middot;&nbsp;
  <a href="#architecture--security">Architecture</a>
  &nbsp;&middot;&nbsp;
  <a href="#development--verification">Verification</a>
</p>

</div>

---

`it-ojt` solves two real internship problems in one fast PWA: keeping daily practicum logs, photo proofs, and DTR reports airtight for school supervisors — and giving the intern team a shared multiplayer 3D island to unwind between shifts.

## Part I — OJT Documentation Workspace

Built with a quiet Swiss aesthetic (light/dark + 5 accent themes, `Plus Jakarta Sans`, `JetBrains Mono` tabular numerals) and strict **`Asia/Manila` (`UTC+08:00`)** date/hour invariants so serverless UTC timestamps never misfile a shift.

| Route | Purpose |
| :--- | :--- |
| `/` & `/day/[date]` | Daily shift logs, rendered-hours progress bar, shift timeline, manual override + one-tap recalculate, and teammate log snapshots |
| `/upload` | Direct-to-storage WebP batch photo uploads (client-side `@jsquash/webp` compression + EXIF capture parsing via `exifr`, concurrency-bounded signed PUTs) |
| `/review` | Admin photo approval queue with inspector pane, bulk actions, rejection sheet, and undo toast |
| `/feed` | Isolated internal team feed with media grids, reaction trays, threaded comments, and live online presence |
| `/reports` | Printable DTR & narrative report studio, weekly reflection editor, OJT PDF document vault, and client-side ZIP bundle export (`fflate`) |
| `/share/[token]` | Read-only, revocable supervisor links displaying DTR tables and approved galleries with zero `anon` database policies |
| `/settings` & `/profile/[id]` | Invite-code rotation, role/module access controls, workspace announcements, storage pruning, and team progress tracking |

## Part II — `/world` Multiplayer 3D Philippine Island

Dynamically imported (`three ^0.187.0`) so zero 3D bytes ever bloat the core documentation routes. Runs a `210m x 145m` Philippine streetscape with silent GPU tier detection (`potato | eco | balanced | high`) and zero-GC physics loops:

- **OJT Studio & Districts** — Customizable intern desks, corkboard, standup hub, server room, pantry, playroom (UNO & Tic-Tac-Toe), and four enterable Filipino-inspired landmarks: **Jabili**, **Starsbak** (with Damo Matcha), **Seven Evelyn**, and **Moby Gym** (with Boxing Ring).
- **Vehicles & Streetscape** — 5 PH motorcycles + TODA tricycles (TFT speedometer, lean-driven physics, Bomba rev-bombing, Web Audio `AudioWorklet` synth), multi-skin **BAYAN** Jeepneys, Torbetet, Ilocos Empanada, and a roaming Malunggay Pandesal vendor with spatial jingle.
- **Competitive Mini-Games** — **Karting GP** across 6 circuits with 14 superpower karts, `1v1–3v3` & Kuroko **Basketball**, **Racket Rivals Badminton**, **Pickleball**, **Perya Color Game**, and **Express Delivery Hustle** with 3D beacons and speed cameras.
- **Island Grind Progression** — Persistent Pesos wallet, Street Rep, win streaks, daily bounties, prestige shop, supply crates, food buffs, and an FPS & island leaderboard (`/api/world/progression`, `/api/world/fps-leaderboard`).

## Architecture & Security

```mermaid
flowchart LR
  Client["Next.js 16 PWA<br/>(React 19 + Tailwind v4)"]
  World["/world Lazy Chunk<br/>(Three.js + AudioWorklet + Realtime)"]
  Proxy["src/proxy.ts<br/>(Session & Route Guards)"]
  API["App Router API<br/>(<=60 LOC handlers + Zod)"]
  DB[("Supabase PostgreSQL<br/>(Strict RLS, Zero Anon)")]
  Storage[("Private Buckets<br/>ojt-photos · ojt-docs")]

  Client --> Proxy --> API
  Client -. dynamic import .-> World
  API --> DB
  API -->|Signed PUT / 3600s Signed GET| Storage
  World <-->|Presence & Broadcast| DB
```

- **Zero-Recursion RLS & Invite Gate:** Membership is enforced via `POST /api/auth/verify-invite` and `private.is_workspace_member()` / `private.is_workspace_admin()` database helpers. `profiles.role` is immutable to non-service clients, and private media is served exclusively through short-lived signed URLs.
- **Egress & Bundle Discipline:** Thumb-first SSR (`480px`), lazy full-res signing (`1920px`) on lightbox open, zero `zod` in client bundles, and a daily Vercel Cron job (`/api/cron/cleanup-orphans`) to sweep orphaned uploads.
- **Performance Guardrails for 3D:** Static geometry batching (`optimizeStaticSubtree()`), `InstancedMesh` frustum culling, `shadowMap.autoUpdate = false` with 12m dynamic rebake, and automated Playwright WebGL2 contact-sheet visual verification.

## Stack

| Category | Packages |
| :--- | :--- |
| **Core** | Next.js `16.5.1`, React `19.3.1`, TypeScript `5.8`, Tailwind CSS `4.3` |
| **Backend & Auth** | `@supabase/ssr`, `@supabase/supabase-js`, PostgreSQL RLS, `zod`, `server-only` |
| **Media & Export** | `@jsquash/webp`, `exifr`, `fflate`, Service Worker (`public/sw.js`) |
| **3D Engine** | `three ^0.187.0` (dynamically imported) |
| **Testing & QA** | Vitest `5.1`, Playwright Core (WebGL2 visual harness), ESLint 9 |

## Development & Verification

### Setup

```bash
git clone https://github.com/kurtstanleydev/it-ojt.git
cd it-ojt
npm install
cp .env.example .env.local
```

Configure the environment variables in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Server-only (never expose with NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_STORAGE_BUCKET=ojt-photos
CRON_SECRET=long-random-secret
WORKSPACE_INVITE_BOOTSTRAP_CODE=initial-invite-code
```

### Scripts

```bash
npm run dev             # Launch Next.js dev server
npm run verify:fast     # Staggered audit + typecheck + scoped eslint & vitest
npm run verify:visual   # Playwright WebGL2 + DOM HUD contact-sheet assertions
npm run map             # Regenerate docs/world-map.md from 3D world sources
npm run verify:ship     # Full release gate: audit, tsc, eslint, vitest, next build
```

See [`docs/schema-reference.md`](docs/schema-reference.md) and [`docs/world-invariants.md`](docs/world-invariants.md) for deep technical documentation.
