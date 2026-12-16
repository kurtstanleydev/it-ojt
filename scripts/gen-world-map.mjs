import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT_PATH = path.join(ROOT, "docs", "world-map.md");
const WARN_LOC = 465;

const ROOTS = [
  { label: "src/lib/world", dir: path.join(ROOT, "src", "lib", "world") },
  { label: "src/components/world", dir: path.join(ROOT, "src", "components", "world") },
];

const TEST_COUPLINGS = [
  ["Rendering, meshes, batching, draw budgets, anchors", "src/lib/world/world-rendering.test.ts"],
  ["Graphics tiers (potato/eco/balanced/high), UI FX", "src/lib/world/graphics-profile.test.ts"],
  ["Badminton, Pickleball, Racket Rivals, waves, GP circuits", "src/lib/world/world-waves.test.ts"],
  ["Karting GP physics, 2-slot items, collisions, hazards", "src/lib/world/vehicles/kart-fx.test.ts"],
  ["Basketball Kuroko + full-court 1v1–3v3", "src/lib/world/basketball/kuroko-engine.test.ts"],
  ["UNO, Tic-Tac-Toe, Boxing, Gym mini-games", "src/lib/world/games/world-games.test.ts"],
  ["Motorcycle & Tricycle AudioWorklet profiles", "src/lib/world/audio/moto-audio.test.ts"],
  ["Layout, hitboxes, pathfinding, realtime helpers", "src/lib/world/world.test.ts"],
];

function walkTs(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkTs(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function countLines(text) {
  if (text.length === 0) return 0;
  let n = 1;
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) n += 1;
  }
  return text.endsWith("\n") ? n - 1 : n;
}

function extractExports(text) {
  const names = [];
  const seen = new Set();
  const re =
    /^export\s+(?:async\s+)?(?:function|const|class|enum)\s+([A-Za-z0-9_]+)/gm;
  for (const m of text.matchAll(re)) {
    const name = m[1];
    if (name && !seen.has(name)) {
      seen.add(name);
      names.push(name);
      if (names.length >= 3) break;
    }
  }
  if (names.length === 0) {
    const typeRe = /^export\s+(?:interface|type)\s+([A-Za-z0-9_]+)/gm;
    for (const m of text.matchAll(typeRe)) {
      const name = m[1];
      if (name && !seen.has(name)) {
        seen.add(name);
        names.push(`t:${name}`);
        if (names.length >= 2) break;
      }
    }
  }
  return names;
}

const lines = [
  "# `/world` Codebase Map (Auto-Generated)",
  "",
  "> Regenerate with `npm run map`. `[!495L]` marks files `>= 465` LOC — pre-split before expanding past 500 LOC.",
  "",
  "## Test & Visual Verification Coupling",
  "",
  "| Domain | Primary Test / Command |",
  "| :--- | :--- |",
  ...TEST_COUPLINGS.map(([domain, testPath]) => `| ${domain} | \`${testPath}\` |`),
  "| Visual WebGL2 + DOM HUD | `npm run verify:visual -- --presets=badm,kart,island` |",
  "",
];

let totalFiles = 0;
let hotCount = 0;

for (const { label, dir } of ROOTS) {
  const files = walkTs(dir).sort((a, b) => a.localeCompare(b));
  totalFiles += files.length;
  lines.push(`## \`${label}\` (${files.length} files)`, "");

  const groups = new Map();
  for (const full of files) {
    const rel = path.relative(dir, full).replaceAll("\\", "/");
    const slash = rel.indexOf("/");
    const group = slash === -1 ? "(root)" : rel.slice(0, slash);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push({ full, rel });
  }

  for (const [group, entries] of [...groups.entries()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  )) {
    lines.push(`### ${group}`);
    for (const { full, rel } of entries) {
      const text = fs.readFileSync(full, "utf8");
      const loc = countLines(text);
      const isHot = loc >= WARN_LOC;
      if (isHot) hotCount += 1;
      const locTag = isHot ? `[!${loc}L]` : `${loc}L`;
      const exps = extractExports(text);
      const expStr = exps.length > 0 ? ` — ${exps.join(", ")}` : "";
      lines.push(`- \`${rel}\` (${locTag})${expStr}`);
    }
    lines.push("");
  }
}

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
const output = lines.join("\n").trimEnd() + "\n";
fs.writeFileSync(OUT_PATH, output, "utf8");
console.log(
  `WORLD_MAP_OK | files=${totalFiles} near465=${hotCount} bytes=${Buffer.byteLength(output, "utf8")} -> docs/world-map.md`,
);
