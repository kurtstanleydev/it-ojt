import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const argv = process.argv.slice(2);
const isShip = argv.includes("--ship");
const isFast = !isShip;
const explicitFilesArg = argv.find((a) => a.startsWith("--files="));
const isWin = process.platform === "win32";

const TSC_BIN = path.join(ROOT, "node_modules", "typescript", "bin", "tsc");
const ESLINT_BIN = path.join(ROOT, "node_modules", "eslint", "bin", "eslint.js");
const VITEST_BIN = path.join(ROOT, "node_modules", "vitest", "vitest.mjs");

function runNode(label, scriptPath, args) {
  const t0 = performance.now();
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [scriptPath, ...args], {
      cwd: ROOT,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, FORCE_COLOR: "0" },
    });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => {
      out += d.toString("utf8");
    });
    child.stderr.on("data", (d) => {
      err += d.toString("utf8");
    });
    child.on("close", (code) => {
      resolve({
        label,
        ok: code === 0,
        code: code ?? 1,
        ms: Math.round(performance.now() - t0),
        out: out.trim(),
        err: err.trim(),
      });
    });
  });
}

function runNpm(label, args) {
  const t0 = performance.now();
  return new Promise((resolve) => {
    const child = spawn(isWin ? "npm.cmd" : "npm", args, {
      cwd: ROOT,
      shell: isWin,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, FORCE_COLOR: "0" },
    });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => {
      out += d.toString("utf8");
    });
    child.stderr.on("data", (d) => {
      err += d.toString("utf8");
    });
    child.on("close", (code) => {
      resolve({
        label,
        ok: code === 0,
        code: code ?? 1,
        ms: Math.round(performance.now() - t0),
        out: out.trim(),
        err: err.trim(),
      });
    });
  });
}

function getChangedFiles() {
  if (explicitFilesArg) {
    return explicitFilesArg
      .slice("--files=".length)
      .split(",")
      .map((s) => s.trim().replaceAll("\\", "/"))
      .filter((f) => f && fs.existsSync(path.join(ROOT, f)));
  }
  try {
    const raw = execFileSync("git", ["status", "--porcelain", "-uall"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    const files = [];
    for (const line of raw.split(/\r?\n/)) {
      if (!line.trim()) continue;
      let rel = line.slice(3).trim();
      if (rel.includes(" -> ")) rel = rel.split(" -> ").pop().trim();
      rel = rel.replace(/^"|"$/g, "").replaceAll("\\", "/");
      if (rel && fs.existsSync(path.join(ROOT, rel))) files.push(rel);
    }
    return files;
  } catch {
    return [];
  }
}

function trimLines(text, maxLines = 45) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length <= maxLines) return lines.join("\n");
  return [
    ...lines.slice(0, maxLines),
    `... (${lines.length - maxLines} more lines truncated)`,
  ].join("\n");
}

function printFailure(res) {
  console.error(`\n[${res.label}] FAILED (exit ${res.code}, ${(res.ms / 1000).toFixed(2)}s)`);
  const combined = [res.err, res.out].filter(Boolean).join("\n");
  if (combined) console.error(trimLines(combined));
}

const wallStart = performance.now();
const changed = isFast ? getChangedFiles() : [];
const lintableChanged = changed.filter(
  (f) => /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(f) && !f.startsWith(".next/"),
);
const srcChanged = changed.filter((f) => f.startsWith("src/"));

const useScopedLint = isFast && lintableChanged.length > 0 && lintableChanged.length <= 40;
const useScopedTests =
  isFast &&
  srcChanged.length > 0 &&
  srcChanged.length <= 35 &&
  !changed.some((f) => /^vitest\.config\./.test(f));

const lintArgs = [
  "--cache",
  "--cache-location",
  "node_modules/.cache/eslint/",
  ...(useScopedLint ? lintableChanged : ["--concurrency=auto"]),
];

const testArgs = useScopedTests
  ? ["related", "--run", "--maxWorkers=50%", "--passWithNoTests", ...srcChanged]
  : ["run", "--maxWorkers=50%"];

const phase1Jobs = [
  runNode("audit", path.join(ROOT, "scripts", "audit.mjs"), isFast ? ["--no-chunks"] : []),
  runNode("typecheck", TSC_BIN, ["--noEmit"]),
  runNode(useScopedLint ? `lint(${lintableChanged.length})` : "lint(all)", ESLINT_BIN, lintArgs),
  runNode(useScopedTests ? `vitest(related:${srcChanged.length})` : "vitest(all)", VITEST_BIN, testArgs),
];

const phase1Results = await Promise.all(phase1Jobs);
const phase1Failed = phase1Results.filter((r) => !r.ok);

if (phase1Failed.length > 0) {
  for (const res of phase1Failed) printFailure(res);
  const summary = phase1Results
    .map((r) => `${r.label}:${r.ok ? "ok" : "FAIL"}(${(r.ms / 1000).toFixed(1)}s)`)
    .join(" | ");
  console.error(
    `\nVERIFY_${isShip ? "SHIP" : "FAST"}_FAIL (${((performance.now() - wallStart) / 1000).toFixed(2)}s) — ${summary}`,
  );
  process.exit(1);
}

const phase2Results = [];
if (isShip) {
  const buildRes = await runNpm("next-build", ["run", "build"]);
  phase2Results.push(buildRes);
  if (!buildRes.ok) {
    printFailure(buildRes);
    console.error(
      `\nVERIFY_SHIP_FAIL during next build (${((performance.now() - wallStart) / 1000).toFixed(2)}s)`,
    );
    process.exit(1);
  }
  const chunkRes = await runNode("chunks", path.join(ROOT, "scripts", "audit.mjs"), ["--chunks-only"]);
  phase2Results.push(chunkRes);
  if (!chunkRes.ok) {
    printFailure(chunkRes);
    process.exit(1);
  }
}

const allResults = [...phase1Results, ...phase2Results];
const summary = allResults
  .map((r) => `${r.label}=${(r.ms / 1000).toFixed(2)}s`)
  .join(" | ");
const auditLine = phase1Results.find((r) => r.label === "audit")?.out ?? "";
console.log(auditLine);
console.log(
  `VERIFY_${isShip ? "SHIP" : "FAST"}_OK (${((performance.now() - wallStart) / 1000).toFixed(2)}s) | ${summary}`,
);
