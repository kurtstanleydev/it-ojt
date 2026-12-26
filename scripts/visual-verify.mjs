import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import tailwindcss from "@tailwindcss/postcss";
import esbuild from "esbuild";
import { chromium } from "playwright-core";
import postcss from "postcss";

const ROOT = process.cwd();
const CACHE_DIR = path.join(ROOT, "node_modules", ".cache", "visual-verify");

const PRESETS = {
  "badm-desktop": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 360 },
  "badm-calm": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 360 },
  "badm-mobile-land": { viewport: { width: 844, height: 390 }, quality: "high", touch: true, compact: true, pool: "touch-high", maxCalls: 360 },
  "badm-mobile-port": { viewport: { width: 390, height: 844 }, quality: "high", touch: true, compact: false, pool: "touch-high", maxCalls: 360 },
  "badm-potato": { viewport: { width: 1280, height: 720 }, quality: "potato", touch: false, pool: "desk-potato", maxCalls: 180 },
  "boxing-desktop": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 420 },
  "hoops-desktop": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 420 },
  "fullcourt-desktop": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 420 },
  "roam-desktop": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 420 },
  "kart-ojt": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 220 },
  "kart-mayon": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 220 },
  "kart-bgc": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 220 },
  "kart-mobile-land": { viewport: { width: 844, height: 390 }, quality: "high", touch: true, compact: true, pool: "touch-high", maxCalls: 220 },
  "kart-ojt-potato": { viewport: { width: 1280, height: 720 }, quality: "potato", touch: false, pool: "desk-potato", maxCalls: 160 },
  "island-town": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 420 },
  "island-jabili": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 420 },
  "island-plaza": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 420 },
  "island-campus": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "campus-high", spawn: { x: 840, y: 740, zoom: -6 }, maxCalls: 420 },
  "island-potato": { viewport: { width: 1280, height: 720 }, quality: "potato", touch: false, pool: "desk-potato", maxCalls: 220 },
  "sky-dawn": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 420 },
  "sky-day": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 420 },
  "sky-uwian": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 420 },
  "sky-night": { viewport: { width: 1280, height: 720 }, quality: "high", touch: false, pool: "desk-high", maxCalls: 420 },
  "sky-potato": { viewport: { width: 1280, height: 720 }, quality: "potato", touch: false, pool: "desk-potato", maxCalls: 220 },
};

const GROUPS = {
  quick: ["badm-desktop", "badm-mobile-land", "kart-ojt", "island-jabili", "kart-ojt-potato"],
  badm: ["badm-desktop", "badm-calm", "badm-mobile-land", "badm-mobile-port", "badm-potato"],
  hud: ["badm-calm", "badm-desktop", "boxing-desktop", "hoops-desktop", "fullcourt-desktop", "roam-desktop"],
  kart: ["kart-ojt", "kart-mayon", "kart-bgc", "kart-mobile-land", "kart-ojt-potato"],
  island: ["island-town", "island-jabili", "island-plaza", "island-campus", "island-potato"],
  sky: ["sky-dawn", "sky-day", "sky-uwian", "sky-night", "sky-potato"],
  potato: ["badm-potato", "kart-ojt-potato", "island-potato"],
  all: Object.keys(PRESETS),
};

function parseArgs() {
  const argv = process.argv.slice(2);
  let presetTokens = ["quick"];
  let outDir = path.join(CACHE_DIR, "out");
  let makeSheet = true;
  let useGpu = process.env.VISUAL_VERIFY_GPU === "1";
  let workers = null;
  for (const arg of argv) {
    if (arg.startsWith("--presets=")) {
      presetTokens = arg.slice("--presets=".length).split(",").map((s) => s.trim()).filter(Boolean);
    } else if (arg.startsWith("--out=")) {
      outDir = path.resolve(ROOT, arg.slice("--out=".length));
    } else if (arg === "--no-sheet") {
      makeSheet = false;
    } else if (arg === "--gpu") {
      useGpu = true;
    } else if (arg === "--swiftshader") {
      useGpu = false;
    } else if (arg.startsWith("--workers=")) {
      const parsed = Number.parseInt(arg.slice("--workers=".length), 10);
      if (!Number.isFinite(parsed) || parsed < 1) {
        throw new Error(`Invalid --workers value "${arg}". Must be a positive integer.`);
      }
      workers = Math.min(4, parsed);
    }
  }
  const resolved = [];
  const seen = new Set();
  for (const tok of presetTokens) {
    const list = GROUPS[tok] ?? [tok];
    for (const id of list) {
      if (seen.has(id)) continue;
      if (!PRESETS[id] && !id.startsWith("zone:")) {
        throw new Error(`Unknown preset "${id}". Valid groups: ${Object.keys(GROUPS).join(", ")}`);
      }
      seen.add(id);
      resolved.push(id);
    }
  }
  return { presets: resolved, outDir, makeSheet, useGpu, workers: workers ?? (useGpu ? 2 : 1) };
}

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("No Chrome/Edge executable found. Set CHROME_PATH env var.");
}

function latestMtimeMs(dir) {
  let max = 0;
  if (!fs.existsSync(dir)) return max;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = latestMtimeMs(full);
      if (sub > max) max = sub;
    } else if (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts") || entry.name.endsWith(".css")) {
      const m = fs.statSync(full).mtimeMs;
      if (m > max) max = m;
    }
  }
  return max;
}

async function compileCssCached() {
  const globalsPath = path.join(ROOT, "src", "app", "globals.css");
  const cacheCssPath = path.join(CACHE_DIR, "styles.css");
  const metaPath = path.join(CACHE_DIR, "styles.meta.json");
  const mtimeMs = Math.max(
    fs.statSync(globalsPath).mtimeMs,
    latestMtimeMs(path.join(ROOT, "src", "components", "world")),
    fs.statSync(path.join(ROOT, "scripts", "world-harness.tsx")).mtimeMs,
  );
  if (fs.existsSync(cacheCssPath) && fs.existsSync(metaPath)) {
    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
      if (meta.mtimeMs === mtimeMs) return fs.readFileSync(cacheCssPath, "utf8");
    } catch {
      // rebuild cache
    }
  }
  const rawCss = fs.readFileSync(globalsPath, "utf8");
  const result = await postcss([tailwindcss({ base: ROOT })]).process(rawCss, {
    from: globalsPath,
  });
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(cacheCssPath, result.css, "utf8");
  fs.writeFileSync(metaPath, JSON.stringify({ mtimeMs }), "utf8");
  return result.css;
}

async function bundleHarness() {
  const outFile = path.join(CACHE_DIR, "harness.bundle.js");
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  await esbuild.build({
    entryPoints: [path.join(ROOT, "scripts", "world-harness.tsx")],
    bundle: true,
    format: "esm",
    jsx: "automatic",
    target: ["es2022"],
    outfile: outFile,
    alias: { "@": path.join(ROOT, "src") },
    define: { "process.env.NODE_ENV": '"production"' },
    logLevel: "silent",
  });
  return fs.readFileSync(outFile, "utf8");
}

async function inspectDom(page) {
  return page.evaluate(() => {
    const cssLoaded =
      getComputedStyle(document.documentElement).getPropertyValue("--bg-canvas").trim().length > 0;
    const horizOverflow = document.documentElement.scrollWidth > window.innerWidth + 2;

    const overlay = document.getElementById("overlay");
    const dupLabels = [];
    const overlaps = [];
    if (overlay && overlay.childElementCount > 0) {
      const buttons = [...overlay.querySelectorAll("button")].filter((el) => {
        const st = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return st.visibility !== "hidden" && st.display !== "none" && r.width > 12 && r.height > 12;
      });
      const labelCounts = new Map();
      const rects = [];
      for (const btn of buttons) {
        const raw = (btn.innerText || btn.getAttribute("aria-label") || "")
          .replace(/\b(LMB|RMB|SPC|ESC|TAB|SHIFT|ALT|CTRL|[0-9]+|[A-Z])\b/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .toUpperCase();
        if (raw.length >= 3) {
          labelCounts.set(raw, (labelCounts.get(raw) ?? 0) + 1);
        }
        rects.push({ label: raw || btn.tagName, r: btn.getBoundingClientRect() });
      }
      for (const [lbl, cnt] of labelCounts.entries()) {
        if (cnt > 1) dupLabels.push(`${lbl}×${cnt}`);
      }
      for (let i = 0; i < rects.length; i += 1) {
        for (let j = i + 1; j < rects.length; j += 1) {
          const a = rects[i].r;
          const b = rects[j].r;
          const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
          const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
          const inter = ix * iy;
          const minArea = Math.min(a.width * a.height, b.width * b.height);
          if (minArea > 0 && inter / minArea > 0.3) {
            overlaps.push(`${rects[i].label}<->${rects[j].label}`);
          }
        }
      }
    }

    const perf = window.__worldHarness?.getPerf?.() ?? null;
    return { cssLoaded, horizOverflow, dupLabels, overlaps, perf };
  });
}

async function analyzeScreenshotsAndBuildSheets(browser, results, outDir, makeSheet) {
  const sheets = [];
  const page = await browser.newPage({ viewport: { width: 1640, height: 1200 } });
  try {
    // 1. True pixel stats directly from real composited PNGs (works with preserveDrawingBuffer:false)
    for (const r of results) {
      const dataUrl = `data:image/png;base64,${fs.readFileSync(r.pngPath).toString("base64")}`;
      r._dataUrl = dataUrl;
      const px = await page.evaluate(async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = 160;
        c.height = 90;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, 160, 90);
        const data = ctx.getImageData(0, 0, 160, 90).data;
        let clipped = 0;
        let sum = 0;
        let sumSq = 0;
        const pixels = 160 * 90;
        for (let i = 0; i < data.length; i += 4) {
          const rCh = data[i];
          const gCh = data[i + 1];
          const bCh = data[i + 2];
          if (rCh >= 253 && gCh >= 253 && bCh >= 253) clipped += 1;
          const lum = 0.299 * rCh + 0.587 * gCh + 0.114 * bCh;
          sum += lum;
          sumSq += lum * lum;
        }
        const mean = sum / pixels;
        const variance = Math.round(Math.sqrt(Math.max(0, sumSq / pixels - mean * mean)) * 10) / 10;
        const clippedPct = Math.round((clipped / pixels) * 1000) / 10;
        return { clippedPct, variance };
      }, dataUrl);
      r.clippedPct = px.clippedPct;
      r.variance = px.variance;
      if (px.clippedPct > 2.5) r.issues.push(`clipped_whites:${px.clippedPct}%`);
      if (px.variance < 4) r.issues.push(`blank_canvas:var=${px.variance}`);
    }

    if (!makeSheet) return sheets;

    // 2. Stitch labeled 2-column contact sheets (<=6 tiles per sheet)
    const perSheet = 6;
    for (let s = 0; s < results.length; s += perSheet) {
      const batch = results.slice(s, s + perSheet);
      const tiles = batch.map((r) => ({
        title: `${r.preset} | ${r.viewport.width}x${r.viewport.height} | ${r.quality} | calls:${r.perf?.calls ?? "?"} clip:${r.clippedPct}% var:${r.variance} ${r.issues.length ? "FAIL" : "OK"}`,
        warn: r.issues.length > 0,
        dataUrl: r._dataUrl,
      }));
      const cols = batch.length === 1 ? 1 : 2;
      const rows = Math.ceil(batch.length / cols);
      const tileW = 780;
      const tileH = 440;
      const headerH = 28;
      const pad = 16;
      const width = cols * tileW + (cols + 1) * pad;
      const height = rows * (tileH + headerH) + (rows + 1) * pad;

      const dataUrl = await page.evaluate(
        async ({ tilesIn, colsIn, tileWIn, tileHIn, headerHIn, padIn, widthIn, heightIn }) => {
          const c = document.createElement("canvas");
          c.width = widthIn;
          c.height = heightIn;
          const ctx = c.getContext("2d");
          ctx.fillStyle = "#09090b";
          ctx.fillRect(0, 0, widthIn, heightIn);
          for (let i = 0; i < tilesIn.length; i += 1) {
            const tile = tilesIn[i];
            const col = i % colsIn;
            const row = Math.floor(i / colsIn);
            const x = padIn + col * (tileWIn + padIn);
            const y = padIn + row * (tileHIn + headerHIn + padIn);
            ctx.fillStyle = tile.warn ? "#7f1d1d" : "#18181b";
            ctx.fillRect(x, y, tileWIn, headerHIn);
            ctx.fillStyle = "#f4f4f5";
            ctx.font = "600 13px ui-monospace, Consolas, monospace";
            ctx.fillText(tile.title, x + 10, y + 18, tileWIn - 20);
            const img = new Image();
            img.src = tile.dataUrl;
            await img.decode();
            const scale = Math.min(tileWIn / img.width, tileHIn / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.fillStyle = "#000";
            ctx.fillRect(x, y + headerHIn, tileWIn, tileHIn);
            ctx.drawImage(img, x + (tileWIn - dw) / 2, y + headerHIn + (tileHIn - dh) / 2, dw, dh);
            ctx.strokeStyle = tile.warn ? "#ef4444" : "#27272a";
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, tileWIn, tileHIn + headerHIn);
          }
          return c.toDataURL("image/png");
        },
        {
          tilesIn: tiles,
          colsIn: cols,
          tileWIn: tileW,
          tileHIn: tileH,
          headerHIn: headerH,
          padIn: pad,
          widthIn: width,
          heightIn: height,
        },
      );
      const sheetPath = path.join(outDir, `sheet-${Math.floor(s / perSheet) + 1}.png`);
      fs.writeFileSync(sheetPath, Buffer.from(dataUrl.split(",")[1], "base64"));
      sheets.push(sheetPath);
    }
  } finally {
    await page.close();
  }
  return sheets;
}

const t0 = performance.now();
const { presets, outDir, makeSheet, useGpu, workers } = parseArgs();
fs.mkdirSync(outDir, { recursive: true });

const [cssContent, bundleJs] = await Promise.all([compileCssCached(), bundleHarness()]);

const html = `<!doctype html>
<html class="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <style>${cssContent}</style>
  <style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#09090b;}</style>
  <script>window.process = { env: { NODE_ENV: "production" } };</script>
</head>
<body>
  <div id="root" style="position:relative;width:100vw;height:100vh;overflow:hidden;">
    <div id="stage" style="width:100%;height:100%;"></div>
    <div id="labels" style="position:absolute;inset:0;pointer-events:none;overflow:hidden;"></div>
    <div id="overlay" style="position:absolute;inset:0;pointer-events:none;overflow:hidden;"></div>
  </div>
  <script type="module" src="/bundle.js"></script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  if (req.url?.startsWith("/bundle.js")) {
    res.writeHead(200, { "Content-Type": "application/javascript; charset=utf-8" });
    res.end(bundleJs);
    return;
  }
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

const glArgs = useGpu
  ? ["--use-gl=angle", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--no-sandbox"]
  : [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
      "--no-sandbox",
    ];

const browser = await chromium.launch({
  executablePath: findBrowserExecutable(),
  headless: true,
  args: glArgs,
});

const pools = new Map();
for (const presetId of presets) {
  const cfg = PRESETS[presetId] ?? {
    viewport: { width: 1280, height: 720 },
    quality: "high",
    touch: false,
    pool: "desk-high",
    maxCalls: 420,
  };
  if (!pools.has(cfg.pool)) pools.set(cfg.pool, []);
  pools.get(cfg.pool).push({ presetId, cfg });
}

const results = [];
const hardErrors = [];

try {
  const poolList = [...pools.values()];
  const maxPoolConcurrency = workers;
  let cursor = 0;

  async function runWorker() {
    while (cursor < poolList.length) {
      const items = poolList[cursor];
      cursor += 1;
      const first = items[0].cfg;
      const ctx = await browser.newContext({
        viewport: first.viewport,
        hasTouch: Boolean(first.touch),
        isMobile: Boolean(first.touch),
      });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on("pageerror", (e) => {
        const msg = `pageerror:${e.message}`;
        pageErrors.push(msg);
        console.error(`[${first.pool}] ${msg}`);
      });
      page.on("console", (m) => {
        if (m.type() === "error") {
          const msg = `console:${m.text()}`;
          pageErrors.push(msg);
          console.error(`[${first.pool}] ${msg}`);
        }
      });

      const q = new URLSearchParams({ quality: first.quality });
      if (first.spawn) {
        q.set("x", String(first.spawn.x));
        q.set("y", String(first.spawn.y));
        if (first.spawn.zoom) q.set("zoom", String(first.spawn.zoom));
      }
      await page.goto(`${baseUrl}/?${q.toString()}`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(
        () => window.__worldHarness?.isReady?.() === true,
        undefined,
        { timeout: 60000 },
      );

      for (const { presetId, cfg } of items) {
        const shotT0 = performance.now();
        const curSize = page.viewportSize();
        if (
          !curSize ||
          curSize.width !== cfg.viewport.width ||
          curSize.height !== cfg.viewport.height
        ) {
          await page.setViewportSize(cfg.viewport);
        }
        const errBefore = pageErrors.length;
        await page.evaluate(
          ({ id, compact }) => window.__worldHarness.applyPreset(id, compact),
          { id: presetId, compact: Boolean(cfg.compact) },
        );
        const metrics = await inspectDom(page);
        const shotErrors = pageErrors.slice(errBefore);
        const issues = [...shotErrors];
        if (!metrics.cssLoaded) issues.push("css_not_loaded");
        if (metrics.horizOverflow) issues.push("horiz_overflow");
        if (metrics.dupLabels.length > 0) issues.push(`dup_labels:${metrics.dupLabels.join(",")}`);
        if (metrics.overlaps.length > 0) issues.push(`btn_overlap:${metrics.overlaps.join(",")}`);
        if (metrics.perf && metrics.perf.calls > cfg.maxCalls) {
          issues.push(`calls_over:${metrics.perf.calls}>${cfg.maxCalls}`);
        }

        const safeName = presetId.replace(/[^a-z0-9_-]/gi, "_");
        const pngPath = path.join(outDir, `${safeName}.png`);
        await page.screenshot({ path: pngPath, animations: "disabled" });
        results.push({
          preset: presetId,
          viewport: cfg.viewport,
          quality: cfg.quality,
          pngPath,
          shotMs: Math.round(performance.now() - shotT0),
          clippedPct: 0,
          variance: 0,
          ...metrics,
          issues,
        });
      }
      await ctx.close();
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(maxPoolConcurrency, poolList.length) }, () => runWorker()),
  );

  // Restore requested order for deterministic contact sheet layout
  results.sort((a, b) => presets.indexOf(a.preset) - presets.indexOf(b.preset));
  const sheets = await analyzeScreenshotsAndBuildSheets(browser, results, outDir, makeSheet);
  for (const r of results) {
    if (r.issues.length > 0) hardErrors.push(`${r.preset}: ${r.issues.join("; ")}`);
  }

  const sec = ((performance.now() - t0) / 1000).toFixed(2);
  for (const r of results) {
    const perfTag = r.perf ? `calls=${r.perf.calls} tris=${r.perf.triangles}` : "calls=n/a";
    console.log(
      `  ${r.issues.length ? "FAIL" : "OK  "} ${r.preset.padEnd(18)} ${r.viewport.width}x${r.viewport.height} ${r.quality.padEnd(6)} ${perfTag.padEnd(22)} clip=${r.clippedPct}% var=${r.variance} (${((r.shotMs ?? 0) / 1000).toFixed(1)}s)${r.issues.length ? ` | ${r.issues.join("; ")}` : ""}`,
    );
  }
  for (const s of sheets) {
    console.log(`SHEET: ${s.replaceAll("\\", "/")}`);
  }
  if (hardErrors.length > 0) {
    console.error(`VISUAL_VERIFY_FAIL (${sec}s) — ${hardErrors.length} preset(s) failed assertions`);
    process.exit(1);
  }
  console.log(`VISUAL_VERIFY_OK (${sec}s) | shots=${results.length} sheets=${sheets.length}`);
} finally {
  await browser.close();
  server.close();
}
