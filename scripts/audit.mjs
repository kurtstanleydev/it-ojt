import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const args = new Set(process.argv.slice(2));
const chunksOnly = args.has("--chunks-only");
const skipChunks = args.has("--no-chunks");
const verbose = args.has("--verbose");

const MAX_MODULE_LOC = 500;
const WARN_MODULE_LOC = 465;
const MAX_API_LOC = 60;
const MAX_GEMINI_BYTES = 24000;

const SERVER_ONLY_REQUIRED = [
  "src/lib/api/rate-limit.ts",
  "src/lib/api/route-helpers.ts",
  "src/lib/auth/callback-service.ts",
  "src/lib/auth/invite.ts",
  "src/lib/auth/onboarding-service.ts",
  "src/lib/auth/session.ts",
  "src/lib/daily-log/daily-log-service.ts",
  "src/lib/documents/document-service.ts",
  "src/lib/env.ts",
  "src/lib/feed/feed-interactions-service.ts",
  "src/lib/feed/feed-queries.ts",
  "src/lib/feed/feed-service.ts",
  "src/lib/notifications/notification-service.ts",
  "src/lib/photos/avatar-resolver.ts",
  "src/lib/photos/media-sign-service.ts",
  "src/lib/photos/orphan-cleanup.ts",
  "src/lib/photos/photo-bulk-service.ts",
  "src/lib/photos/photo-service.ts",
  "src/lib/photos/review-service.ts",
  "src/lib/profile/profile-queries.ts",
  "src/lib/profile/profile-service.ts",
  "src/lib/r2/delete.ts",
  "src/lib/r2/keys.ts",
  "src/lib/r2/presign.ts",
  "src/lib/reports/queries.ts",
  "src/lib/reports/weekly-reflection-service.ts",
  "src/lib/share/share-public-queries.ts",
  "src/lib/share/share-service.ts",
  "src/lib/share/tokens.ts",
  "src/lib/supabase/admin.ts",
  "src/lib/supabase/jwks.ts",
  "src/lib/supabase/proxy.ts",
  "src/lib/supabase/server.ts",
  "src/lib/timeline/folders-queries.ts",
  "src/lib/timeline/member-queries.ts",
  "src/lib/timeline/queries.ts",
  "src/lib/timeline/search-queries.ts",
  "src/lib/workspace/audit-log.ts",
  "src/lib/workspace/invite-code-service.ts",
  "src/lib/workspace/member-service.ts",
  "src/lib/workspace/settings.ts",
  "src/lib/workspace/storage-usage.ts",
  "src/lib/workspace/team-progress.ts",
  "src/lib/world/world-queries.ts",
];

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function countLines(filePath) {
  const buf = fs.readFileSync(filePath, "utf8");
  if (buf.length === 0) return 0;
  let lines = 1;
  for (let i = 0; i < buf.length; i += 1) {
    if (buf.charCodeAt(i) === 10) lines += 1;
  }
  if (buf.endsWith("\n")) lines -= 1;
  return lines;
}

function toRel(filePath) {
  return path.relative(ROOT, filePath).replaceAll("\\", "/");
}

function checkClientChunks(failures) {
  const chunksDir = path.join(ROOT, ".next", "static", "chunks");
  if (!fs.existsSync(chunksDir)) return { status: "skipped" };
  const jsFiles = walkFiles(chunksDir).filter((f) => f.endsWith(".js"));
  const zodHits = [];
  const supabaseHits = [];
  for (const file of jsFiles) {
    const text = fs.readFileSync(file, "utf8");
    if (/\bZod(?:Error|Object|String|Number|Type|Schema)\b|zod\/v[34]/.test(text)) {
      zodHits.push(toRel(file));
    }
    if (
      /\/app\/layout-|\/chunks\/main-app-|\/chunks\/webpack-/.test(toRel(file)) &&
      /createClient.*supabase|@supabase\/supabase-js/.test(text)
    ) {
      supabaseHits.push(toRel(file));
    }
  }
  if (zodHits.length > 0) {
    failures.push(`ZOD_CLIENT_LEAK: ${zodHits.join(", ")}`);
  }
  if (supabaseHits.length > 0) {
    failures.push(`EAGER_SUPABASE_CHUNK: ${supabaseHits.join(", ")}`);
  }
  return { status: "checked", files: jsFiles.length, zodHits: zodHits.length };
}

const t0 = performance.now();
const failures = [];

if (chunksOnly) {
  const chunkInfo = checkClientChunks(failures);
  const ms = Math.round(performance.now() - t0);
  if (failures.length > 0) {
    console.error(`AUDIT_CHUNKS_FAIL (${ms}ms)\n${failures.join("\n")}`);
    process.exit(1);
  }
  console.log(`AUDIT_CHUNKS_OK (${ms}ms) | chunks=${chunkInfo.files ?? 0} zod=0`);
  process.exit(0);
}

// 1. Non-test module LOC (< 500)
const moduleFiles = [
  ...walkFiles(path.join(ROOT, "src", "components")),
  ...walkFiles(path.join(ROOT, "src", "lib")),
].filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f));

let maxModuleLoc = 0;
let maxModulePath = "";
const nearCap = [];
for (const file of moduleFiles) {
  const loc = countLines(file);
  const rel = toRel(file);
  if (loc > maxModuleLoc) {
    maxModuleLoc = loc;
    maxModulePath = rel;
  }
  if (loc >= MAX_MODULE_LOC) {
    failures.push(`LOC_OVER_500: ${rel} (${loc} lines)`);
  } else if (loc >= WARN_MODULE_LOC) {
    nearCap.push({ rel, loc });
  }
}

// 2. API route LOC (<= 60)
const apiFiles = walkFiles(path.join(ROOT, "src", "app", "api")).filter(
  (f) => path.basename(f) === "route.ts",
);
let maxApiLoc = 0;
for (const file of apiFiles) {
  const loc = countLines(file);
  if (loc > maxApiLoc) maxApiLoc = loc;
  if (loc > MAX_API_LOC) {
    failures.push(`API_LOC_OVER_60: ${toRel(file)} (${loc} lines)`);
  }
}

// 3. GEMINI.md byte cap
const geminiPath = path.join(ROOT, "GEMINI.md");
const geminiBytes = fs.existsSync(geminiPath) ? fs.statSync(geminiPath).size : 0;
if (geminiBytes >= MAX_GEMINI_BYTES) {
  failures.push(`GEMINI_OVER_CAP: ${geminiBytes} >= ${MAX_GEMINI_BYTES} bytes`);
}

// 4. Pure *-anchors.ts runtime import guard (prevents circular ESM TDZ)
const anchorFiles = walkFiles(path.join(ROOT, "src")).filter((f) =>
  f.endsWith("-anchors.ts"),
);
const FORBIDDEN_ANCHOR_RE =
  /^\s*import\s+(?!type\b).*from\s+["']([^"']+)["']/gm;
for (const file of anchorFiles) {
  const text = fs.readFileSync(file, "utf8");
  for (const match of text.matchAll(FORBIDDEN_ANCHOR_RE)) {
    const spec = match[1] ?? "";
    if (spec.endsWith("-anchors")) continue;
    if (
      /(?:^|\/)(?:layout|three-room|three-outdoors|three-town-shops)(?:$|\/)|builder|^three$/.test(
        spec,
      )
    ) {
      failures.push(`ANCHOR_RUNTIME_IMPORT: ${toRel(file)} imports "${spec}"`);
    }
  }
}

// 5. Server-only boundary guard
let serverOnlyOk = 0;
for (const rel of SERVER_ONLY_REQUIRED) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) continue;
  const head = fs.readFileSync(full, "utf8").slice(0, 600);
  if (/import\s+["']server-only["']/.test(head)) {
    serverOnlyOk += 1;
  } else {
    failures.push(`MISSING_SERVER_ONLY: ${rel}`);
  }
}

// 6. Client chunks check (if .next exists and not skipped in fast mode)
const chunkInfo = skipChunks ? { status: "skipped" } : checkClientChunks(failures);

const ms = Math.round(performance.now() - t0);
if (failures.length > 0) {
  console.error(`AUDIT_FAIL (${ms}ms) — ${failures.length} issue(s):`);
  for (const item of failures) console.error(`  - ${item}`);
  process.exit(1);
}

const chunkTag =
  chunkInfo.status === "checked" ? `chunks=${chunkInfo.files}(zod=0)` : "chunks=n/a";
console.log(
  `AUDIT_OK (${ms}ms) | modules=${moduleFiles.length} max=${maxModuleLoc}L(${path.basename(maxModulePath)}) near465=${nearCap.length} | api=${apiFiles.length} max=${maxApiLoc}L | gemini=${geminiBytes}B | anchors=${anchorFiles.length} | serverOnly=${serverOnlyOk} | ${chunkTag}`,
);
if (verbose && nearCap.length > 0) {
  nearCap.sort((a, b) => b.loc - a.loc);
  console.log("NEAR_CAP (>=465L):");
  for (const item of nearCap.slice(0, 15)) {
    console.log(`  ${item.loc}L  ${item.rel}`);
  }
}
