const isFn = (value) => typeof value === "function";

export function normalizePlugin(plugin) {
  if (!plugin) return null;
  if (isFn(plugin)) {
    const normalized = plugin();
    return normalized && typeof normalized === "object" ? normalized : null;
  }
  return typeof plugin === "object" ? plugin : null;
}

export function normalizePluginList(plugins = []) {
  return plugins.flatMap((plugin) => {
    const normalized = normalizePlugin(plugin);
    return normalized ? [normalized] : [];
  });
}

export function composePlugins(...groups) {
  return normalizePluginList(groups.flat());
}

export function defineCompilerOptions(options = {}) {
  return {
    name: "zetro-compiler",
    mode: "development",
    jsxRuntime: "automatic",
    jsxImportSource: "zetro",
    sourcemap: true,
    minify: false,
    treeShaking: true,
    react: false,
    reactRefresh: false,
    rollupPlugins: [],
    esbuildPlugins: [],
    define: {},
    ...options,
  };
}

export function createCompilerConfig(options = {}) {
  const opts = defineCompilerOptions(options);
  const rollupPlugins = normalizePluginList(opts.rollupPlugins);
  const esbuildPlugins = normalizePluginList(opts.esbuildPlugins);

  return {
    ...opts,
    rollupPlugins,
    esbuildPlugins,
  };
}

export function withPluginPreset(options = {}) {
  const opts = createCompilerConfig(options);
  return {
    ...opts,
    rollupPlugins: composePlugins(opts.rollupPlugins, opts.react && opts.reactPlugin, opts.reactRefresh && opts.reactRefreshPlugin),
  };
}

export function mergeRollupPlugins(...groups) {
  return composePlugins(...groups);
}

export function mergeEsbuildPlugins(...groups) {
  return composePlugins(...groups);
}

export function createRollupInputConfig(options = {}) {
  const opts = createCompilerConfig(options);
  return {
    input: opts.input ?? "src/index.js",
    treeshake: opts.treeShaking,
    plugins: composePlugins(
      opts.rollupPlugins,
      opts.plugins,
      opts.react && opts.reactPlugin,
      opts.reactRefresh && opts.reactRefreshPlugin,
    ),
  };
}

export function createRollupOutputConfig(options = {}) {
  const opts = createCompilerConfig(options);
  return {
    file: opts.file ?? "dist/zetro.esm.js",
    format: opts.format ?? "esm",
    sourcemap: opts.sourcemap,
    exports: "named",
  };
}

export function createEsbuildOptions(options = {}) {
  const opts = createCompilerConfig(options);
  return {
    jsx: opts.jsxRuntime,
    jsxImportSource: opts.jsxImportSource,
    minify: opts.minify,
    sourcemap: opts.sourcemap,
    treeShaking: opts.treeShaking,
    define: opts.define,
    plugins: composePlugins(opts.esbuildPlugins, opts.esbuildPlugin),
  };
}

export function registerCompilerPlugin(plugins, plugin) {
  const normalized = normalizePlugin(plugin);
  if (normalized) plugins.push(normalized);
  return plugins;
}

export function createPluginRegistry() {
  const rollupPlugins = [];
  const esbuildPlugins = [];

  return {
    rollupPlugins,
    esbuildPlugins,
    useRollup(plugin) {
      return registerCompilerPlugin(rollupPlugins, plugin);
    },
    useEsbuild(plugin) {
      return registerCompilerPlugin(esbuildPlugins, plugin);
    },
    getRollupPlugins() {
      return [...rollupPlugins];
    },
    getEsbuildPlugins() {
      return [...esbuildPlugins];
    },
  };
}

export function isPluginLike(value) {
  return Boolean(value && typeof value === "object" && (isFn(value.transform) || isFn(value.resolveId) || isFn(value.load) || isFn(value.setup) || isFn(value.name)));
}

export function createCompilerPreset(options = {}) {
  const cfg = createCompilerConfig(options);
  const registry = createPluginRegistry();

  for (const plugin of cfg.rollupPlugins) registry.useRollup(plugin);
  for (const plugin of cfg.esbuildPlugins) registry.useEsbuild(plugin);

  return {
    ...cfg,
    registry,
    rollup: {
      input: createRollupInputConfig(cfg),
      output: createRollupOutputConfig(cfg),
    },
    esbuild: createEsbuildOptions(cfg),
  };
}
