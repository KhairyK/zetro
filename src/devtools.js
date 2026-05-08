const listeners = new Set();
const hasWindow = typeof globalThis.window !== "undefined";

export const ZETRO_DEVTOOLS_EVENT = "__ZETRO_DEVTOOLS_EVENT__";

export function getDevtoolsHook() {
  if (!globalThis.__ZETRO_DEVTOOLS__) {
    const hook = {
      emit(event, payload) {
        for (const listener of listeners) listener({ event, payload });
        if (hasWindow && typeof globalThis.window.dispatchEvent === "function") {
          try {
            globalThis.window.dispatchEvent(
              new CustomEvent(ZETRO_DEVTOOLS_EVENT, { detail: { event, payload } })
            );
          } catch {
            // ignore in non-DOM environments
          }
        }
      },
      subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
    globalThis.__ZETRO_DEVTOOLS__ = hook;
  }

  return globalThis.__ZETRO_DEVTOOLS__;
}

export function emitDevtools(event, payload) {
  getDevtoolsHook().emit(event, payload);
}

export function subscribeDevtools(listener) {
  return getDevtoolsHook().subscribe(listener);
}
