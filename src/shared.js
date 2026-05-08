export const TEXT = Symbol("Zetro.Text");
export const Fragment = Symbol("Zetro.Fragment");

export function isRenderable(value) {
  return value !== null && value !== undefined && value !== false && value !== true;
}

export function isArray(value) {
  return Array.isArray(value);
}

function createTextVNode(value) {
  return { type: TEXT, value: String(value), el: null, key: null };
}

export function toVNode(value) {
  if (!isRenderable(value)) return null;

  if (Array.isArray(value)) {
    const out = [];
    const stack = [...value].reverse();

    while (stack.length) {
      const item = stack.pop();
      const vnode = toVNode(item);
      if (vnode == null) continue;
      if (Array.isArray(vnode)) {
        for (let i = vnode.length - 1; i >= 0; i--) {
          stack.push(vnode[i]);
        }
      } else {
        out.push(vnode);
      }
    }

    return out;
  }

  if (typeof value === "string" || typeof value === "number") {
    return createTextVNode(value);
  }

  return value;
}

export function normalizeChildren(children) {
  const normalized = toVNode(children);
  if (normalized == null) return [];
  return Array.isArray(normalized) ? normalized : [normalized];
}

export function depsChanged(prevDeps, nextDeps) {
  if (nextDeps === undefined) return true;
  if (prevDeps === undefined) return true;
  if (!Array.isArray(prevDeps) || !Array.isArray(nextDeps)) return true;
  if (prevDeps.length !== nextDeps.length) return true;

  for (let i = 0; i < prevDeps.length; i++) {
    if (!Object.is(prevDeps[i], nextDeps[i])) return true;
  }
  return false;
}

export function keyOf(vnode, fallbackIndex = null) {
  if (!vnode || typeof vnode !== "object") return fallbackIndex;
  return vnode.key ?? fallbackIndex;
}

export function isText(vnode) {
  return vnode && vnode.type === TEXT;
}

export function isFragment(vnode) {
  return vnode && vnode.type === Fragment;
}
