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

function killProcessTree(child) {
  if (!child.pid) return;
  if (isWin) {
    try {
      spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
        stdio: "ignore",
        windowsHide: true,
      });
    } catch {
      try {
        child.kill();
      } catch {}
    }
    return;
  }
  try {
    child.kill("SIGTERM");
  } catch {}
}

function runNode(label, scriptPath, args, signal) {
  const t0 = performance.now();
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve({ label, ok: false, aborted: true, code: 1, ms: 0, out: "", err: "" });
      return;
    }
    const child = spawn(process.execPath, [scriptPath, ...args], {
      cwd: ROOT,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, FORCE_COLOR: "0" },
    });
    let out = "";
    let err = "";
    let aborted = false;
    const onAbort = () => {
      aborted = true;
      killProcessTree(child);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    child.stdout.on("data", (d) => {
      out += d.toString("utf8");
    });
    child.stderr.on("data", (d) => {
      err += d.toString("utf8");
    });
    child.on("close", (code) => {
      signal?.removeEventListener("abort", onAbort);
      resolve({
        label,
        ok: !aborted && code === 0,
        aborted,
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
  "--concurrency=2",
  ...(useScopedLint ? lintableChanged : []),
];

const bailArgs = isFast ? ["--bail=1"] : [];
const testArgs = useScopedTests
  ? ["related", "--run", "--maxWorkers=2", "--passWithNoTests", ...bailArgs, ...srcChanged]
  : ["run", "--maxWorkers=2", ...bailArgs];

const phase1Controller = new AbortController();
const runFailFast = (label, scriptPath, args) =>
  runNode(label, scriptPath, args, phase1Controller.signal).then((res) => {
    if (!res.ok && !res.aborted && !phase1Controller.signal.aborted) {
      phase1Controller.abort();
    }
    return res;
  });

// Stagger Phase 1 into 2 bounded pairs (<=6 V8 threads total on 16 GB / 8-core host)
const phase1aResults = await Promise.all([
  runFailFast("audit", path.join(ROOT, "scripts", "audit.mjs"), isFast ? ["--no-chunks"] : []),
  runFailFast("typecheck", TSC_BIN, ["--noEmit"]),
]);
const phase1bResults = phase1Controller.signal.aborted
  ? []
  : await Promise.all([
      runFailFast(useScopedLint ? `lint(${lintableChanged.length})` : "lint(all)", ESLINT_BIN, lintArgs),
      runFailFast(useScopedTests ? `vitest(related:${srcChanged.length})` : "vitest(all)", VITEST_BIN, testArgs),
    ]);

const phase1Results = [...phase1aResults, ...phase1bResults];
const phase1Failed = phase1Results.filter((r) => !r.ok && !r.aborted);

if (phase1Failed.length > 0) {
  for (const res of phase1Failed) printFailure(res);
  const summary = phase1Results
    .map((r) => `${r.label}:${r.ok ? "ok" : r.aborted ? "aborted" : "FAIL"}(${(r.ms / 1000).toFixed(1)}s)`)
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
