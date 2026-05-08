import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";

import { globSync } from "glob";
import * as esbuild from "esbuild";
import { rollup } from "rollup";
import esbuildPlugin from "rollup-plugin-esbuild";
import { watch as chokidarWatch } from "chokidar";
import { ESLint } from "eslint";
import * as prettier from "prettier";

const DEFAULT_IGNORE = ["node_modules/**", "dist/**", "output/**"];

const memory = new Map();

export function resolveCwd(cwd, filePath) {
  return path.resolve(cwd, filePath);
}

export function exists(filePath) {
  try {
    fs.accessSync(filePath);
    return true;
  } catch {
    return false;
  }
}

export function normalizeList(value, fallback = []) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string" && value.trim()) return [value.trim()];
  return [...fallback];
}

export function unique(items) {
  return [...new Set(items)];
}

export function sha1(text) {
  return crypto.createHash("sha1").update(text).digest("hex");
}

export async function loadJsModule(filePath) {
  const mod = await import(pathToFileURL(filePath).href);
  return mod.default ?? mod;
}

export async function loadTsModule(filePath) {
  const source = fs.readFileSync(filePath, "utf8");
  const result = await esbuild.transform(source, {
    loader: "ts",
    format: "esm",
    target: "es2020",
    sourcemap: "inline",
    sourcefile: filePath
  });

  const encoded = Buffer.from(result.code, "utf8").toString("base64");
  const mod = await import(`data:text/javascript;base64,${encoded}`);
  return mod.default ?? mod;
}

export async function loadConfig(cwd, candidates, defaults) {
  for (const name of candidates) {
    const filePath = resolveCwd(cwd, name);
    if (!exists(filePath)) continue;
    const mod = name.endsWith(".ts") || name.endsWith(".mts")
      ? await loadTsModule(filePath)
      : await loadJsModule(filePath);
    return {
      ...(defaults ?? {}),
      ...mod,
      __file: filePath
    };
  }

  return {
    ...(defaults ?? {}),
    __file: ""
  };
}

export async function loadCompilerConfig(cwd, defaults = {}) {
  const candidates = [
    "zetro.config.ts",
    "zetro.config.mts",
    "zetro.config.js",
    "zetro.config.mjs",
    "internal.config.ts",
    "internal.config.mts",
    "internal.config.js",
    "internal.config.mjs"
  ];

  const loaded = await loadConfig(cwd, candidates, defaults);
  return {
    name: loaded.name ?? defaults.name ?? "zetro-compiler",
    mode: loaded.mode ?? defaults.mode ?? "development",
    entry: loaded.entry ?? defaults.entry ?? "src/**/*.{js,jsx,ts,tsx}",
    ignore: normalizeList(loaded.ignore, defaults.ignore ?? DEFAULT_IGNORE),
    outDir: loaded.outDir ?? defaults.outDir ?? "dist",
    serveDir: loaded.serveDir ?? defaults.serveDir ?? loaded.outDir ?? defaults.outDir ?? "dist",
    port: loaded.port ?? defaults.port ?? 3000,
    jsxImportSource: loaded.jsxImportSource ?? defaults.jsxImportSource ?? "../src",
    target: loaded.target ?? defaults.target ?? "es2020",
    sourcemap: loaded.sourcemap ?? defaults.sourcemap ?? true,
    minify: loaded.minify ?? defaults.minify ?? false,
    watch: loaded.watch ?? defaults.watch ?? true,
    spa: loaded.spa ?? defaults.spa ?? false,
    cache: loaded.cache ?? defaults.cache ?? "normal",
    hmr: loaded.hmr ?? defaults.hmr ?? false,
    optimize: loaded.optimize ?? defaults.optimize ?? "normal",
    strictLint: loaded.strictLint ?? defaults.strictLint ?? true,
    lintFix: loaded.lintFix ?? defaults.lintFix ?? false,
    configFiles: candidates,
    rollupPlugins: loaded.rollupPlugins ?? defaults.rollupPlugins ?? [],
    esbuildPlugins: loaded.esbuildPlugins ?? defaults.esbuildPlugins ?? [],
    define: loaded.define ?? defaults.define ?? {},
    __file: loaded.__file ?? ""
  };
}

export function collectEntries(cwd, entry, ignore = []) {
  const patterns = normalizeList(entry);
  return unique(patterns.flatMap((pattern) => globSync(pattern, {
    cwd,
    absolute: true,
    nodir: true,
    ignore
  })));
}

export function createRollupPlugins(config) {
  const corePlugin = esbuildPlugin({
    include: /\.[jt]sx?$/,
    exclude: /node_modules/,
    jsx: "automatic",
    jsxImportSource: config.jsxImportSource,
    target: config.target,
    sourceMap: config.sourcemap,
    minify: config.minify
  });

  return [corePlugin, ...normalizeList(config.rollupPlugins, [])];
}

export function createInputOptions(config, entries) {
  return {
    input: entries,
    plugins: createRollupPlugins(config),
    treeshake: config.optimize === "aggressive",
    onwarn(warning, warn) {
      if (warning.code === "THIS_IS_UNDEFINED") return;
      warn(warning);
    }
  };
}

export function createOutputOptions(config) {
  const outDir = path.resolve(process.cwd(), config.outDir);
  return {
    dir: outDir,
    format: "esm",
    sourcemap: config.sourcemap,
    entryFileNames: config.optimize === "aggressive" ? "[name]-[hash].js" : "[name].js",
    chunkFileNames: config.optimize === "aggressive" ? "chunks/[name]-[hash].js" : "chunks/[name].js",
    assetFileNames: "assets/[name]-[hash][extname]"
  };
}

export async function bundle(config, entries) {
  const inputOptions = createInputOptions(config, entries);
  const outputOptions = createOutputOptions(config);
  const bundle = await rollup(inputOptions);
  await bundle.write(outputOptions);
  await bundle.close();
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".html": return "text/html; charset=utf-8";
    case ".js": return "text/javascript; charset=utf-8";
    case ".mjs": return "text/javascript; charset=utf-8";
    case ".css": return "text/css; charset=utf-8";
    case ".json": return "application/json; charset=utf-8";
    case ".svg": return "image/svg+xml";
    case ".png": return "image/png";
    case ".jpg":
    case ".jpeg": return "image/jpeg";
    case ".gif": return "image/gif";
    case ".map": return "application/json; charset=utf-8";
    default: return "application/octet-stream";
  }
}

function injectDevClient(html) {
  const clientTag = '<script type="module" src="/__devc-client.js"></script>';
  if (html.includes(clientTag)) return html;
  if (html.includes("</body>")) return html.replace("</body>", `${clientTag}</body>`);
  return `${html}\n${clientTag}\n`;
}

export function createDevClientScript(mode = "normal") {
  const aggressive = mode === "aggressive";
  return `const es = new EventSource("/__devc_hmr");\n` +
    `const reload = () => location.reload();\n` +
    `es.addEventListener("reload", reload);\n` +
    `es.addEventListener("message", (e) => {\n` +
    `  try {\n` +
    `    const data = JSON.parse(e.data || "{}");\n` +
    `    if (${aggressive}) { console.debug("[DevC HMR]", data); }\n` +
    `    reload();\n` +
    `  } catch { reload(); }\n` +
    `});\n` +
    `es.onerror = () => { if (${aggressive}) console.debug("[DevC HMR] reconnecting..."); };\n`;
}

export function createHttpServer(rootDir, options = {}) {
  const { spa = false, clientScript = "" } = options;
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);

    if (clientScript && urlPath === "/__devc-client.js") {
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/javascript; charset=utf-8");
      res.end(clientScript);
      return;
    }

    const filePath = path.join(rootDir, urlPath === "/" ? "index.html" : urlPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      res.statusCode = 200;
      res.setHeader("Content-Type", contentType(filePath));
      if (path.extname(filePath).toLowerCase() === ".html") {
        const html = fs.readFileSync(filePath, "utf8");
        res.end(clientScript ? injectDevClient(html) : html);
      } else {
        fs.createReadStream(filePath).pipe(res);
      }
      return;
    }

    if (spa) {
      const indexPath = path.join(rootDir, "index.html");
      if (fs.existsSync(indexPath)) {
        res.statusCode = 200;
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        const html = fs.readFileSync(indexPath, "utf8");
        res.end(clientScript ? injectDevClient(html) : html);
        return;
      }
    }

    res.statusCode = 404;
    res.end("Not Found");
  });

  return server;
}

export async function listen(server, port) {
  await new Promise((resolve) => server.listen(port, resolve));
}

export async function lintFiles(files, options = {}) {
  const eslint = new ESLint({ fix: !!options.fix });
  const results = await eslint.lintFiles(files);
  if (options.fix) await ESLint.outputFixes(results);
  const formatter = await eslint.loadFormatter("stylish");
  const formatted = await formatter.format(results);
  const ok = results.every((r) => (r.errorCount ?? 0) === 0);
  return { ok, formatted, results };
}

export async function formatFile(filePath, source) {
  const cfg = await prettier.resolveConfig(filePath);
  const formatted = await prettier.format(source, {
    ...(cfg ?? {}),
    filepath: filePath
  });
  return typeof formatted === "string" ? formatted : String(formatted);
}

export async function runZeninth(files, options = {}) {
  const report = await lintFiles(files, options);
  if (options.prettier) {
    for (const file of files) {
      const src = fs.readFileSync(file, "utf8");
      const formatted = await formatFile(file, src);
      if (formatted !== src) fs.writeFileSync(file, formatted, "utf8");
    }
  }
  return report;
}

export function remember(key, value) {
  memory.set(key, value);
}

export function hasRemembered(key) {
  return memory.has(key);
}

export function getRemembered(key) {
  return memory.get(key);
}

export function clearRemembered() {
  memory.clear();
}

export async function maybeLint(config, entries) {
  if (!config.strictLint) return { ok: true, formatted: "", results: [] };
  return runZeninth(entries, { fix: config.lintFix, prettier: true });
}
