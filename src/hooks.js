import { runtime } from "./context.js";
import { depsChanged } from "./shared.js";
import { scheduleUpdate } from "./scheduler.js";
import { createI18n } from "./i18n.js";

function ensureInstance(name) {
  if (!runtime.currentInstance) {
    throw new Error(`${name} must be called inside a component`);
  }
  return runtime.currentInstance;
}

/**
 * Zetro state hook
 * @template T
 * @param {T | (() => T)} initial - Initial state value or lazy initializer
 * @returns {[T, (value: T | ((prev: T) => T)) => void]}
 */
export function useState(initial) {
  const instance = ensureInstance("US/useState");
  const hooks = instance.hooks;
  const idx = runtime.hookIndex++;

  if (hooks[idx] === undefined || hooks[idx].type !== "state") {
    hooks[idx] = {
      type: "state",
      value: typeof initial === "function" ? initial() : initial,
    };
  }

  const setState = (nextValue) => {
    const hook = hooks[idx];
    const next = typeof nextValue === "function" ? nextValue(hook.value) : nextValue;
    if (Object.is(hook.value, next)) return;
    hook.value = next;
    scheduleUpdate(instance.update);
  };

  return [hooks[idx].value, setState];
}

/**
 * Persistent mutable reference (does NOT trigger re-render)
 * @template T
 * @param {T} initialValue
 * @returns {{ current: T }}
 */
export function useRef(initialValue) {
  const instance = ensureInstance("UR/useRef");
  const hooks = instance.hooks;
  const idx = runtime.hookIndex++;

  if (hooks[idx] === undefined || hooks[idx].type !== "ref") {
    hooks[idx] = {
      type: "ref",
      current: initialValue,
    };
  }

  return hooks[idx];
}

/**
 * Memoize computed value
 * @template T
 * @param {() => T} factory - Function to compute value
 * @param {any[]} deps - Dependency array
 * @returns {T}
 */
export function useMemo(factory, deps) {
  const instance = ensureInstance("UM/useMemo");
  const hooks = instance.hooks;
  const idx = runtime.hookIndex++;
  const prev = hooks[idx];

  if (!prev || prev.type !== "memo" || depsChanged(prev.deps, deps)) {
    const value = factory();
    hooks[idx] = { type: "memo", value, deps };
    return value;
  }

  return prev.value;
}

/**
 * Runs side effects after render
 * @param {() => (void | (() => void))} create - Effect function
 * @param {any[]} [deps] - Dependency array
 * @returns {void}
 */
export function useEffect(create, deps) {
  const instance = ensureInstance("UE/useEffect");
  const hooks = instance.hooks;
  const idx = runtime.hookIndex++;
  const prev = hooks[idx];

  if (!prev || prev.type !== "effect") {
    hooks[idx] = {
      type: "effect",
      create,
      deps,
      nextDeps: deps,
      cleanup: null,
      changed: true,
      hasRun: false,
    };
    return;
  }

  prev.create = create;
  prev.nextDeps = deps;
  prev.changed = depsChanged(prev.deps, deps);
}

const i18n = createI18n({
  localesPath: "./locales",
  fallbackLocale: "en",
});

/**
 * I18n hook
 * @returns {{
 *  t: (key: string, params?: Record<string, any>) => string,
 *  locale: string,
 *  ready: boolean,
 *  setLocale: (locale: string) => Promise<string>,
 *  loadLocale: (locale: string) => Promise<Record<string, any>>,
 *  preload: (locales: string[] | string) => Promise<void>,
 *  setMessages: (locale: string, messages: Record<string, any>) => void,
 *  detectBrowserLocale: () => string
 * }}
 */
export function useI18n() {
  const [, forceUpdate] = useState(0);
  const [locale, setLocaleState] = useState(i18n.getLocale());
  const [ready, setReady] = useState(i18n.isReady());

  useEffect(() => {
    const unsubscribe = i18n.subscribe(() => {
      setLocaleState(i18n.getLocale());
      setReady(i18n.isReady());
      forceUpdate((n) => n + 1);
    });

    void i18n.init();

    return unsubscribe;
  }, []);

  return {
    t: i18n.t,
    locale,
    ready,
    setLocale: i18n.setLocale,
    loadLocale: i18n.loadLocale,
    preload: i18n.preload,
    setMessages: i18n.setMessages,
    detectBrowserLocale: i18n.detectBrowserLocale,
  };
}

export function resetHooks() {
  runtime.hookIndex = 0;
}
