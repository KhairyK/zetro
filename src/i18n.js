const DEFAULT_OPTIONS = {
  localesPath: "./locales",
  fallbackLocale: "en",
  supportedLocales: [],
  cacheStrategy: "stale-while-revalidate", // memory | cache-first | network-first | stale-while-revalidate
  ttlMs: 5 * 60 * 1000,
};

function normalizeLocale(locale) {
  return String(locale ?? "")
    .trim()
    .replaceAll("_", "-")
    .toLowerCase();
}

function baseLocale(locale) {
  return normalizeLocale(locale).split("-")[0];
}

function unique(list) {
  return [...new Set(list.filter(Boolean))];
}

function localeCandidates(locale) {
  const loc = normalizeLocale(locale);
  if (!loc) return [];
  const base = baseLocale(loc);
  return unique([loc, base]);
}

function splitTopLevel(input, maxParts = 3) {
  const parts = [];
  let buf = "";
  let depth = 0;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (ch === "{") depth++;
    if (ch === "}") depth--;

    if (ch === "," && depth === 0 && parts.length < maxParts - 1) {
      parts.push(buf.trim());
      buf = "";
      continue;
    }

    buf += ch;
  }

  parts.push(buf.trim());
  return parts;
}

function readBracedBlock(text, openIndex) {
  let depth = 0;

  for (let i = openIndex; i < text.length; i++) {
    if (text[i] === "{") depth++;
    if (text[i] === "}") depth--;

    if (depth === 0) {
      return {
        content: text.slice(openIndex + 1, i),
        end: i,
      };
    }
  }

  return null;
}

function parseOptions(text) {
  const options = {};
  let i = 0;

  while (i < text.length) {
    while (i < text.length && /\s/.test(text[i])) i++;
    if (i >= text.length) break;

    let key = "";
    while (i < text.length && !/\s|\{/.test(text[i])) {
      key += text[i];
      i++;
    }

    while (i < text.length && /\s/.test(text[i])) i++;
    if (text[i] !== "{") break;

    const block = readBracedBlock(text, i);
    if (!block) break;

    options[key] = block.content;
    i = block.end + 1;
  }

  return options;
}

function getByPath(obj, path) {
  if (!obj || typeof obj !== "object") return undefined;
  if (!path.includes(".")) return obj[path];

  const parts = path.split(".");
  let cur = obj;

  for (const part of parts) {
    if (!cur || typeof cur !== "object") return undefined;
    cur = cur[part];
  }

  return cur;
}

function resolveLocaleFromCandidates(candidates, supportedLocales, fallbackLocale) {
  const normalizedSupported = supportedLocales.map(normalizeLocale).filter(Boolean);

  for (const candidate of candidates) {
    const loc = normalizeLocale(candidate);
    if (!loc) continue;

    if (normalizedSupported.length === 0) return loc;

    if (normalizedSupported.includes(loc)) return loc;

    const base = baseLocale(loc);
    const byBase = normalizedSupported.find((item) => baseLocale(item) === base);
    if (byBase) return byBase;
  }

  return normalizeLocale(fallbackLocale);
}

function detectBrowserLocale(supportedLocales = [], fallbackLocale = "en") {
  const candidates = [];

  if (typeof navigator !== "undefined") {
    if (Array.isArray(navigator.languages)) candidates.push(...navigator.languages);
    if (navigator.language) candidates.push(navigator.language);
  }

  return resolveLocaleFromCandidates(candidates, supportedLocales, fallbackLocale);
}

function formatMessage(message, params = {}, locale = "en") {
  if (typeof message === "function") {
    return String(message(params));
  }

  if (typeof message !== "string") {
    return String(message ?? "");
  }

  function resolve(text) {
    let out = "";
    let i = 0;

    while (i < text.length) {
      const ch = text[i];

      if (ch !== "{") {
        out += ch;
        i++;
        continue;
      }

      const block = readBracedBlock(text, i);
      if (!block) {
        out += ch;
        i++;
        continue;
      }

      out += resolveToken(block.content.trim());
      i = block.end + 1;
    }

    return out;
  }

  function resolveToken(content) {
    const parts = splitTopLevel(content, 3);

    if (parts.length === 1) {
      const key = parts[0].trim();
      const value = params?.[key];
      return value == null ? `{${content}}` : String(value);
    }

    const [varNameRaw, typeRaw, ...rest] = parts;
    const varName = varNameRaw.trim();
    const type = typeRaw.trim();
    const value = params?.[varName];
    const options = parseOptions(rest.join(","));

    if (type === "plural") {
      const numeric = Number(value);
      const exactKey = `=${numeric}`;
      const selected =
        options[exactKey] ??
        options[new Intl.PluralRules(locale).select(Number.isFinite(numeric) ? numeric : 0)] ??
        options.other;

      if (selected == null) return `{${content}}`;

      return resolve(String(selected)).replaceAll("#", String(value ?? 0));
    }

    if (type === "select") {
      const selected = options[String(value)] ?? options.other;
      if (selected == null) return `{${content}}`;
      return resolve(String(selected));
    }

    return `{${content}}`;
  }

  return resolve(message);
}

function isObjectLike(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function resolveFetchCandidates(requestedLocale, fallbackLocale) {
  return unique([...localeCandidates(requestedLocale), ...localeCandidates(fallbackLocale)]);
}

export function createI18n(options = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  const store = new Map();
  const cacheMeta = new Map();
  const subscribers = new Set();
  const inFlight = new Map();
  const backgroundRefreshes = new Map();

  let currentLocale = detectBrowserLocale(opts.supportedLocales, opts.fallbackLocale);
  let ready = false;
  let initPromise = null;

  function notify() {
    for (const fn of subscribers) fn(currentLocale);
  }

  function subscribe(fn) {
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  }

  function getLocale() {
    return currentLocale;
  }

  function isReady() {
    return ready;
  }

  function resolveFileUrl(locale) {
    const base = String(opts.localesPath || "./locales").replace(/\/+$/, "");
    return `${base}/${normalizeLocale(locale)}.json`;
  }

  function getCachedRecord(locale) {
    const loc = normalizeLocale(locale);
    if (!store.has(loc)) return null;
    return {
      data: store.get(loc),
      updatedAt: cacheMeta.get(loc)?.updatedAt ?? 0,
    };
  }

  function cacheLocale(locale, data, aliasOf = null) {
    const loc = normalizeLocale(locale);
    const value = isObjectLike(data) ? data : {};
    const now = Date.now();

    store.set(loc, value);
    cacheMeta.set(loc, { updatedAt: now });

    if (aliasOf) {
      const alias = normalizeLocale(aliasOf);
      store.set(alias, value);
      cacheMeta.set(alias, { updatedAt: now });
    }

    return value;
  }

  function isExpired(locale) {
    const loc = normalizeLocale(locale);
    const meta = cacheMeta.get(loc);
    if (!meta) return true;
    if (!Number.isFinite(opts.ttlMs) || opts.ttlMs <= 0) return false;
    return Date.now() - meta.updatedAt > opts.ttlMs;
  }

  async function fetchLocaleFromNetwork(locale) {
    const loc = normalizeLocale(locale);
    const candidates = resolveFetchCandidates(loc, opts.fallbackLocale);

    for (const candidate of candidates) {
      const url = resolveFileUrl(candidate);

      try {
        const res = await fetch(url, { cache: "no-cache" });
        if (!res.ok) continue;

        const data = await res.json();
        if (!isObjectLike(data)) continue;

        cacheLocale(loc, data, candidate !== loc ? candidate : null);
        return data;
      } catch {
        // try next candidate
      }
    }

    const fallback = normalizeLocale(opts.fallbackLocale);
    const fallbackCached = store.get(fallback);
    if (fallbackCached) {
      cacheLocale(loc, fallbackCached, fallback);
      return fallbackCached;
    }

    cacheLocale(loc, {});
    return {};
  }

  async function ensureLocale(locale, { force = false } = {}) {
    const loc = normalizeLocale(locale);
    if (!loc) return {};

    const cached = getCachedRecord(loc);
    const strategy = opts.cacheStrategy;

    if (!force && cached && strategy !== "network-first") {
      const shouldRefresh = strategy === "stale-while-revalidate" && isExpired(loc);

      if (shouldRefresh && !backgroundRefreshes.has(loc)) {
        backgroundRefreshes.set(
          loc,
          fetchLocaleFromNetwork(loc).finally(() => backgroundRefreshes.delete(loc))
        );
      }

      return cached.data;
    }

    if (inFlight.has(loc)) return inFlight.get(loc);

    const task = (async () => {
      const data = await fetchLocaleFromNetwork(loc);
      return data;
    })().finally(() => inFlight.delete(loc));

    inFlight.set(loc, task);
    return task;
  }

  async function init() {
    if (initPromise) return initPromise;

    initPromise = (async () => {
      currentLocale = detectBrowserLocale(opts.supportedLocales, opts.fallbackLocale);
      await ensureLocale(opts.fallbackLocale);
      await ensureLocale(currentLocale);
      ready = true;
      notify();
      return currentLocale;
    })();

    return initPromise;
  }

  async function setLocale(locale) {
    const next = resolveLocaleFromCandidates(
      localeCandidates(locale),
      opts.supportedLocales,
      opts.fallbackLocale
    );

    currentLocale = next || normalizeLocale(opts.fallbackLocale);
    await ensureLocale(currentLocale);
    ready = true;
    notify();
    return currentLocale;
  }

  function t(key, params = {}) {
    const current = store.get(currentLocale) || {};
    const fallback = store.get(normalizeLocale(opts.fallbackLocale)) || {};

    const message = getByPath(current, key) ?? getByPath(fallback, key);
    if (message == null) return key;

    return formatMessage(message, params, currentLocale);
  }

  async function tAsync(key, params = {}) {
    await ensureLocale(currentLocale);
    await ensureLocale(opts.fallbackLocale);
    return t(key, params);
  }

  async function preload(locales = []) {
    const list = Array.isArray(locales) ? locales : [locales];
    await Promise.all(list.map((locale) => ensureLocale(locale)));
  }

  function warm(locale) {
    const loc = normalizeLocale(locale);
    if (!loc) return;
    if (inFlight.has(loc) || backgroundRefreshes.has(loc)) return;

    backgroundRefreshes.set(
      loc,
      ensureLocale(loc).finally(() => backgroundRefreshes.delete(loc))
    );
  }

  function clearCache(locale) {
    if (!locale) {
      store.clear();
      cacheMeta.clear();
      return;
    }

    const loc = normalizeLocale(locale);
    store.delete(loc);
    cacheMeta.delete(loc);
  }

  function hasLocale(locale) {
    return store.has(normalizeLocale(locale));
  }

  return {
    init,
    preload,
    warm,
    loadLocale: ensureLocale,
    setLocale,
    getLocale,
    isReady,
    hasLocale,
    subscribe,
    setMessages(locale, messages) {
      const loc = normalizeLocale(locale);
      const data = isObjectLike(messages) ? messages : {};
      cacheLocale(loc, data);
      notify();
    },
    clearCache,
    detectBrowserLocale: () => detectBrowserLocale(opts.supportedLocales, opts.fallbackLocale),
    t,
    tAsync,
    _internal: {
      normalizeLocale,
      baseLocale,
      formatMessage,
      resolveFileUrl,
      localeCandidates,
    },
  };
}
