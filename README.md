<div align="center">

<img src="public/images/world-arrival-island.webp" alt="IT OJT 3D Philippine Island World" width="220" />

<h1>IT OJT Workspace &amp; 3D Philippine Island</h1>

<p><em>Quiet Swiss practicum documentation from 8 AM to 5 PM. A multiplayer Three.js Philippine streetscape the second you clock out.</em></p>

<p>
  <a href="https://it-ojt.vercel.app"><strong>Launch Workspace</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#0800-am--the-ojt-workspace">The Day Shift</a>
  &nbsp;&middot;&nbsp;
  <a href="#0501-pm--welcome-to-the-island-world">The 3D Island</a>
  &nbsp;&middot;&nbsp;
  <a href="#architecture--invariants">Architecture</a>
  &nbsp;&middot;&nbsp;
  <a href="#run--verify">Verify &amp; Run</a>
</p>

</div>

---

Internships usually mean chasing teammates for shift photos in group chats, wrestling with DTR spreadsheets at 11 PM, and having nowhere fun to hang out as a cohort. **`it-ojt`** packs both halves into a single **Next.js 16 + Supabase + Three.js** PWA — keeping the 3D engine completely lazy-loaded so the daily logbook stays razor-fast.

## 08:00 AM — The OJT Workspace

Engineered with a calm Swiss-grid UI (light/dark + 5 accent presets, `Plus Jakarta Sans`, `JetBrains Mono` tabular numerals) and strict **`Asia/Manila` (`UTC+08:00`)** date math so serverless UTC servers never misfile a shift across midnight.

| Route | What Happens Here |
| :--- | :--- |
| `/` & `/day/[date]` | Daily shift logs, rendered-hours progress bar, shift timeline, manual hour override with 1-tap recalculate, and teammate daily snapshots |
| `/upload` | Client-side WebP compression (`@jsquash/webp`) + EXIF timestamp extraction (`exifr`) + direct-to-bucket signed PUT uploads (concurrency 3) |
| `/review` | Admin photo approval gate with side-by-side inspector, bulk approve/reject, rejection reason sheet, and undo toast |
| `/feed` | Private team feed with media grids, reaction trays, threaded comments, and live online presence |
| `/reports` | Printable DTR & weekly narrative studio, OJT PDF vault, and client-side ZIP export (`fflate`) |
| `/share/[token]` | Revocable read-only links for school supervisors — zero `anon` database policies |
| `/settings` | Invite-code rotation, per-member module toggles, workspace announcements, and feed storage pruning |

## 05:01 PM — Welcome to the Island (`/world`)

Hit `/world` and the app dynamically imports a `210m x 145m` multiplayer Philippine city built in **Three.js (`^0.187.0`)** with zero-GC physics loops and silent 4-tier GPU scaling:

```text
  THE ISLAND POCKET GUIDE (210m × 145m · Multiplayer Realtime)
  ──────────────────────────────────────────────────────────────────────────
  EAT & HANG OUT  │ OJT Studio (custom desks, corkboard, UNO & Tic-Tac-Toe)
                  │ Enterable Jabili, Starsbak (Damo Matcha), Seven Evelyn
                  │ Torbetet, Ilocos Empanada & roaming Malunggay Pandesal
  ────────────────┼─────────────────────────────────────────────────────────
  RIDE & RACE     │ 5 PH Motorcycles + TODA Tricycles (TFT speedo, lean
                  │ physics, Bomba rev-bombing & AudioWorklet engine synth)
                  │ Multi-skin BAYAN Jeepneys · Karting GP (6 circuits,
                  │ 14 karts with unique superpowers & chassis-tinted VFX)
  ────────────────┼─────────────────────────────────────────────────────────
  SETTLE SCORES   │ Moby Gym + Boxing Ring · 1v1–3v3 & Kuroko Basketball
                  │ Racket Rivals Badminton · Pickleball · Perya Color Game
                  │ Express Delivery Hustle (3D beacons & speed cameras)
  ────────────────┼─────────────────────────────────────────────────────────
  ISLAND GRIND    │ Pesos wallet · Street Rep · Win Streaks · Daily Bounties
                  │ Prestige Shop · Supply Crates · Food Buffs · Leaderboards
```

**4-Tier Graphics Pact:** `potato` (30 FPS survival mode, zero blur/shadows) &rarr; `eco` &rarr; `balanced` &rarr; `high` (full `AgXToneMapping`, layered glows, spring motion, and 3D VFX) — verified automatically via headless Playwright WebGL2 contact sheets (`npm run verify:visual`).

## Architecture & Invariants

```mermaid
flowchart LR
  PWA["Next.js 16 + React 19 PWA<br/>(Vercel sin1)"] --> Proxy["src/proxy.ts<br/>Session & Route Guards"]
  PWA -. lazy dynamic import .-> Three["/world Three.js 0.187<br/>Static Batching · InstancedMesh · AudioWorklet"]
  Proxy --> API["App Router API<br/>(<=60 LOC handlers + Zod)"]
  API --> DB[("Supabase PostgreSQL<br/>Zero-Recursion RLS · Zero Anon")]
  API -->|Signed PUT / 3600s Signed GET| Storage[("Private Buckets<br/>ojt-photos · ojt-docs")]
  Three <-->|Realtime Presence & Broadcast| DB
```

- **Security:** Invite-code gate (`/api/auth/verify-invite`), `server-only` guards enforced by `npm run audit`, immutable `profiles.role`, constant-time secret checks, and daily orphan cleanup cron (`/api/cron/cleanup-orphans`).
- **Egress Hygiene:** Thumb-first SSR (`480px`), lazy full-resolution signing (`1920px`) on lightbox open, zero `zod` in client chunks, and strict `< 500 LOC` file caps.

## Run & Verify

```bash
git clone https://github.com/kurtstanleydev/it-ojt.git
cd it-ojt
npm install
cp .env.example .env.local   # Add Supabase URL/keys, CRON_SECRET & invite bootstrap code
npm run dev
```

```bash
npm run verify:fast     # Staggered audit + tsc + scoped eslint & vitest
npm run verify:visual   # Playwright WebGL2 + DOM HUD contact-sheet assertions
npm run map             # Auto-generate docs/world-map.md from 3D sources
npm run verify:ship     # Full release gate: audit, tsc, eslint, vitest, next build
```

Deep references: [`docs/schema-reference.md`](docs/schema-reference.md) · [`docs/world-invariants.md`](docs/world-invariants.md)
