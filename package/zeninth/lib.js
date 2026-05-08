import fs from "node:fs/promises";
import path from "node:path";

const LINTABLE_EXTENSIONS = new Set([".js", ".jsx", ".mjs", ".cjs"]);
const DEFAULT_IGNORES = new Set(["node_modules", "dist", "output", ".git", "coverage"]);

export function parseArgs(argv) {
  const out = {
    fix: false,
    cwd: process.cwd(),
    formatter: "stylish",
    paths: []
  };

  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === "--fix") {
      out.fix = true;
      continue;
    }

    if (arg === "--cwd" && argv[i + 1]) {
      out.cwd = path.resolve(argv[++i]);
      continue;
    }

    if (arg.startsWith("--cwd=")) {
      out.cwd = path.resolve(arg.slice("--cwd=".length));
      continue;
    }

    if (arg === "--formatter" && argv[i + 1]) {
      out.formatter = argv[++i];
      continue;
    }

    if (arg.startsWith("--formatter=")) {
      out.formatter = arg.slice("--formatter=".length);
      continue;
    }

    if (arg.startsWith("-")) {
      continue;
    }

    out.paths.push(arg);
  }

  return out;
}

export function isLintableFile(filePath) {
  return LINTABLE_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

async function walkDirectory(dirPath, fileList) {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    if (DEFAULT_IGNORES.has(entry.name)) {
      continue;
    }

    const fullPath = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      await walkDirectory(fullPath, fileList);
      continue;
    }

    if (entry.isFile() && isLintableFile(fullPath)) {
      fileList.push(fullPath);
    }
  }
}

export async function collectLintFiles(targets, cwd = process.cwd()) {
  const list = [];
  const seeds = targets.length ? targets : [cwd];

  for (const rawTarget of seeds) {
    const target = path.resolve(cwd, rawTarget);

    try {
      const stat = await fs.stat(target);
      if (stat.isDirectory()) {
        await walkDirectory(target, list);
      } else if (stat.isFile() && isLintableFile(target)) {
        list.push(target);
      }
    } catch {
      continue;
    }
  }

  return [...new Set(list)].sort();
}
