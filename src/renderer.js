import { runtime, pushCurrentInstance, popCurrentInstance } from "./context.js";
import { Fragment, TEXT, normalizeChildren, toVNode } from "./shared.js";
import { schedulePassive } from "./scheduler.js";
import { emitDevtools } from "./devtools.js";

function normalizeRootVNode(value) {
  const vnode = toVNode(value);
  if (Array.isArray(vnode)) {
    return {
      type: Fragment,
      props: { children: vnode },
      key: null,
      el: null,
      start: null,
      end: null,
      instance: null,
    };
  }
  return vnode;
}

function isEventProp(key, value) {
  return /^on[A-Z]/.test(key) && typeof value === "function";
}

function setProp(el, key, value, oldValue) {
  if (key === "children") return;

  if (key === "className") {
    if (value == null || value === false) el.removeAttribute("class");
    else el.setAttribute("class", value);
    return;
  }

  if (key === "style" && value && typeof value === "object") {
    for (const k in oldValue || {}) {
      if (!(k in value)) el.style[k] = "";
    }
    for (const k in value) el.style[k] = value[k];
    return;
  }

  if (isEventProp(key, value)) {
    const event = key.slice(2).toLowerCase();
    if (oldValue) el.removeEventListener(event, oldValue);
    el.addEventListener(event, value);
    return;
  }

  if (value === true) {
    el.setAttribute(key, "");
    return;
  }

  if (value == null || value === false) {
    el.removeAttribute(key);
  } else if (key in el && typeof value !== "object") {
    try {
      el[key] = value;
    } catch {
      el.setAttribute(key, value);
    }
  } else {
    el.setAttribute(key, value);
  }
}

function patchProps(el, oldProps = {}, newProps = {}) {
  for (const key in oldProps) {
    if (key === "children") continue;
    if (!(key in newProps)) {
      const oldValue = oldProps[key];
      if (isEventProp(key, oldValue)) {
        el.removeEventListener(key.slice(2).toLowerCase(), oldValue);
      } else if (key === "className") {
        el.removeAttribute("class");
      } else if (key === "style" && oldValue && typeof oldValue === "object") {
        for (const k in oldValue) el.style[k] = "";
      } else if (key in el) {
        try {
          el[key] = typeof el[key] === "boolean" ? false : "";
        } catch {
          el.removeAttribute(key);
        }
      } else {
        el.removeAttribute(key);
      }
    }
  }

  for (const key in newProps) {
    if (key === "children") continue;
    if (!Object.is(oldProps[key], newProps[key])) {
      setProp(el, key, newProps[key], oldProps[key]);
    }
  }
}

function getFirstDomNode(vnode) {
  vnode = normalizeRootVNode(vnode);
  if (!vnode) return null;
  if (vnode.type === TEXT) return vnode.el;
  if (vnode.type === Fragment) return vnode.start;
  if (typeof vnode.type === "function") return vnode.el;
  return vnode.el;
}

function getLastDomNode(vnode) {
  vnode = normalizeRootVNode(vnode);
  if (!vnode) return null;
  if (vnode.type === TEXT) return vnode.el;
  if (vnode.type === Fragment) return vnode.end;
  if (typeof vnode.type === "function") return getLastDomNode(vnode.instance?.subTree || vnode.el);
  return vnode.el;
}

function isVNodeAlreadyBeforeAnchor(vnode, anchor) {
  vnode = normalizeRootVNode(vnode);
  if (!vnode || anchor == null) return true;

  if (vnode.type === TEXT || typeof vnode.type === "string") {
    return vnode.el?.nextSibling === anchor;
  }

  if (typeof vnode.type === "function") {
    return isVNodeAlreadyBeforeAnchor(vnode.instance?.subTree || vnode, anchor);
  }

  if (vnode.type === Fragment) {
    return vnode.end?.nextSibling === anchor;
  }

  return vnode.el?.nextSibling === anchor;
}

function moveVNode(vnode, container, anchor = null) {
  vnode = normalizeRootVNode(vnode);
  if (!vnode || isVNodeAlreadyBeforeAnchor(vnode, anchor)) return;

  if (vnode.type === TEXT || typeof vnode.type === "string") {
    const node = vnode.el;
    if (node && node !== anchor) container.insertBefore(node, anchor || null);
    return;
  }

  if (typeof vnode.type === "function") {
    moveVNode(vnode.instance?.subTree || vnode, container, anchor);
    return;
  }

  if (vnode.type === Fragment) {
    let node = vnode.start;
    const end = vnode.end?.nextSibling || null;
    while (node && node !== end) {
      const next = node.nextSibling;
      if (node !== anchor) container.insertBefore(node, anchor || null);
      node = next;
    }
  }
}

function mountText(vnode, container, anchor) {
  const node = document.createTextNode(vnode.value);
  vnode.el = node;
  container.insertBefore(node, anchor || null);
  emitDevtools("mount:text", { vnode });
}

function patchText(oldVNode, newVNode) {
  const node = (newVNode.el = oldVNode.el);
  if (node && node.nodeValue !== newVNode.value) {
    node.nodeValue = newVNode.value;
  }
}

function mountElement(vnode, container, anchor) {
  const el = document.createElement(vnode.type);
  vnode.el = el;

  const props = vnode.props || {};
  const children = normalizeChildren(props.children);
  vnode.props = { ...props, children };

  for (const key in props) {
    if (key !== "children") setProp(el, key, props[key], undefined);
  }

  for (const child of children) {
    patch(null, child, el, null);
  }

  container.insertBefore(el, anchor || null);
  emitDevtools("mount:element", { vnode });
}

function patchElement(oldVNode, newVNode) {
  const el = (newVNode.el = oldVNode.el);

  const oldChildren = normalizeChildren(oldVNode.props?.children);
  const newChildren = normalizeChildren(newVNode.props?.children);

  oldVNode.props = { ...(oldVNode.props || {}), children: oldChildren };
  newVNode.props = { ...(newVNode.props || {}), children: newChildren };

  patchProps(el, oldVNode.props || {}, newVNode.props || {});
  patchChildren(oldVNode, newVNode, el, null);
}

function mountFragment(vnode, container, anchor) {
  const start = document.createComment("Zetro.Fragment");
  const end = document.createComment("/Zetro.Fragment");
  const children = normalizeChildren(vnode.props?.children);

  vnode.props = { ...(vnode.props || {}), children };
  vnode.start = start;
  vnode.end = end;
  vnode.el = start;

  container.insertBefore(start, anchor || null);
  container.insertBefore(end, anchor || null);

  for (const child of children) {
    patch(null, child, container, end);
  }

  emitDevtools("mount:fragment", { vnode });
}

function patchFragment(oldVNode, newVNode) {
  newVNode.start = oldVNode.start;
  newVNode.end = oldVNode.end;
  newVNode.el = oldVNode.el;

  const oldChildren = normalizeChildren(oldVNode.props?.children);
  const newChildren = normalizeChildren(newVNode.props?.children);

  oldVNode.props = { ...(oldVNode.props || {}), children: oldChildren };
  newVNode.props = { ...(newVNode.props || {}), children: newChildren };

  patchChildren(oldVNode, newVNode, oldVNode.start.parentNode, oldVNode.end);
}

function commitEffects(instance) {
  if (instance.isUnmounted) return;

  for (const hook of instance.hooks) {
    if (!hook || hook.type !== "effect") continue;
    if (!hook.changed && hook.hasRun) continue;

    if (typeof hook.cleanup === "function") {
      try {
        hook.cleanup();
      } catch (err) {
        setTimeout(() => {
          throw err;
        });
      }
    }

    hook.changed = false;
    hook.deps = hook.nextDeps;
    hook.hasRun = true;
    const cleanup = hook.create?.();
    hook.cleanup = typeof cleanup === "function" ? cleanup : null;
  }
}

function cleanupEffects(instance) {
  for (const hook of instance.hooks) {
    if (!hook || hook.type !== "effect") continue;
    if (typeof hook.cleanup === "function") {
      try {
        hook.cleanup();
      } catch (err) {
        setTimeout(() => {
          throw err;
        });
      }
    }
    hook.cleanup = null;
    hook.changed = false;
    hook.hasRun = false;
  }
}

function unmount(vnode) {
  vnode = normalizeRootVNode(vnode);
  if (!vnode) return;

  if (vnode.type === TEXT) {
    vnode.el?.remove?.();
    emitDevtools("unmount:text", { vnode });
    return;
  }

  if (vnode.type === Fragment) {
    for (const child of normalizeChildren(vnode.props?.children)) unmount(child);
    vnode.start?.remove?.();
    vnode.end?.remove?.();
    emitDevtools("unmount:fragment", { vnode });
    return;
  }

  if (typeof vnode.type === "function") {
    const instance = vnode.instance;
    if (instance) {
      unmount(instance.subTree);
      cleanupEffects(instance);
      instance.isUnmounted = true;
      emitDevtools("unmount:component", { vnode });
    }
    return;
  }

  for (const child of normalizeChildren(vnode.props?.children)) unmount(child);
  vnode.el?.remove?.();
  emitDevtools("unmount:element", { vnode });
}

function mountComponent(vnode, container, anchor) {
  const instance = {
    vnode,
    container,
    anchor,
    hooks: [],
    subTree: null,
    isMounted: false,
    isUnmounted: false,
    update: null,
  };

  vnode.instance = instance;
  instance.update = () => {
    if (instance.isUnmounted) return;
    updateComponentInstance(instance);
  };

  pushCurrentInstance(instance);
  try {
    const subTree = normalizeRootVNode(vnode.type(vnode.props || {}));
    instance.subTree = subTree;
  } finally {
    popCurrentInstance();
  }

  patch(null, instance.subTree, container, anchor);

  vnode.el = getFirstDomNode(instance.subTree);
  instance.isMounted = true;
  scheduleComponentEffects(instance);
  emitDevtools("mount:component", { vnode });
}

function updateComponentInstance(instance) {
  if (instance.isUnmounted) return;

  pushCurrentInstance(instance);
  let nextTree;
  try {
    nextTree = normalizeRootVNode(instance.vnode.type(instance.vnode.props || {}));
  } finally {
    popCurrentInstance();
  }

  const prevTree = instance.subTree;
  instance.subTree = nextTree;

  patch(prevTree, nextTree, instance.container, instance.anchor);
  instance.vnode.el = getFirstDomNode(nextTree);
  scheduleComponentEffects(instance);
  emitDevtools("update:component", { vnode: instance.vnode });
}

function scheduleComponentEffects(instance) {
  if (!instance._effectJob) {
    instance._effectJob = () => commitEffects(instance);
  }
  schedulePassive(instance._effectJob);
}

function updateComponent(oldVNode, newVNode, container, anchor) {
  const instance = oldVNode.instance;
  newVNode.instance = instance;
  instance.vnode = newVNode;
  instance.container = container;
  instance.anchor = anchor;
  instance.update();
}

function patchChildren(oldVNode, newVNode, container, anchor = null) {
  const oldChildren = normalizeChildren(oldVNode.props?.children);
  const newChildren = normalizeChildren(newVNode.props?.children);

  oldVNode.props = { ...(oldVNode.props || {}), children: oldChildren };
  newVNode.props = { ...(newVNode.props || {}), children: newChildren };

  const hasKeys =
    oldChildren.some((child) => child?.key != null) ||
    newChildren.some((child) => child?.key != null);

  if (!hasKeys) {
    const commonLen = Math.min(oldChildren.length, newChildren.length);
    for (let i = 0; i < commonLen; i++) {
      patch(oldChildren[i], newChildren[i], container, null);
    }
    if (newChildren.length > oldChildren.length) {
      for (let i = commonLen; i < newChildren.length; i++) {
        patch(null, newChildren[i], container, anchor);
      }
    } else if (oldChildren.length > newChildren.length) {
      for (let i = commonLen; i < oldChildren.length; i++) unmount(oldChildren[i]);
    }
    return;
  }

  const oldKeyed = new Map();
  const oldUnkeyed = [];
  oldChildren.forEach((child, index) => {
    if (child?.key != null) oldKeyed.set(child.key, child);
    else oldUnkeyed.push({ child, index });
  });

  const usedOld = new Set();
  let cursorAnchor = anchor;
  let unkeyedCursor = oldUnkeyed.length - 1;

  for (let i = newChildren.length - 1; i >= 0; i--) {
    const next = newChildren[i];
    let old = null;

    if (next?.key != null && oldKeyed.has(next.key)) {
      old = oldKeyed.get(next.key);
    } else if (next?.key == null) {
      while (unkeyedCursor >= 0 && usedOld.has(oldUnkeyed[unkeyedCursor].child)) {
        unkeyedCursor--;
      }
      if (unkeyedCursor >= 0) {
        old = oldUnkeyed[unkeyedCursor].child;
        unkeyedCursor--;
      }
    }

    if (old) usedOld.add(old);
    patch(old, next, container, cursorAnchor);
    moveVNode(next, container, cursorAnchor);
    cursorAnchor = getFirstDomNode(next);
  }

  for (const old of oldChildren) {
    if (!usedOld.has(old)) unmount(old);
  }
}

function patch(oldVNode, newVNode, container, anchor = null) {
  oldVNode = normalizeRootVNode(oldVNode);
  newVNode = normalizeRootVNode(newVNode);

  if (oldVNode === newVNode) return;

  if (oldVNode == null) {
    mount(newVNode, container, anchor);
    return;
  }

  if (newVNode == null) {
    unmount(oldVNode);
    return;
  }

  if (oldVNode.key !== newVNode.key) {
    const oldNode = getFirstDomNode(oldVNode);
    const nextAnchor = oldNode?.nextSibling || anchor;
    unmount(oldVNode);
    mount(newVNode, container, nextAnchor);
    return;
  }

  if (oldVNode.type !== newVNode.type) {
    const oldNode = getFirstDomNode(oldVNode);
    const nextAnchor = oldNode?.nextSibling || anchor;
    unmount(oldVNode);
    mount(newVNode, container, nextAnchor);
    return;
  }

  if (newVNode.type === TEXT) {
    patchText(oldVNode, newVNode);
    return;
  }

  if (newVNode.type === Fragment) {
    patchFragment(oldVNode, newVNode);
    return;
  }

  if (typeof newVNode.type === "string") {
    patchElement(oldVNode, newVNode);
    return;
  }

  if (typeof newVNode.type === "function") {
    updateComponent(oldVNode, newVNode, container, anchor);
  }
}

function mount(vnode, container, anchor = null) {
  vnode = normalizeRootVNode(vnode);
  if (!vnode) return;

  if (vnode.type === TEXT) {
    mountText(vnode, container, anchor);
    return;
  }

  if (vnode.type === Fragment) {
    mountFragment(vnode, container, anchor);
    return;
  }

  if (typeof vnode.type === "function") {
    mountComponent(vnode, container, anchor);
    return;
  }

  mountElement(vnode, container, anchor);
}

export function render(vnode, container) {
  const prev = container._vnode || null;
  patch(prev, vnode, container, null);
  container._vnode = normalizeRootVNode(vnode);
}

export function renderNewPage(vnode, container, options = {}) {
  const {
    url,
    title,
    state = null,
    replace = false,
    scrollToTop = true,
    historyMode = "auto",
  } = options;

  const hasWindow = typeof window !== "undefined";

  if (hasWindow) {
    const nextUrl = url ?? null;

    if (nextUrl && window.history) {
      if (replace) window.history.replaceState(state, "", nextUrl);
      else window.history.pushState(state, "", nextUrl);
    } else if (historyMode === "replace" && window.history && hasWindow) {
      try {
        window.history.replaceState(state, "", window.location?.href || "");
      } catch {
        // ignore history errors
      }
    }

    if (typeof title === "string" && typeof document !== "undefined") {
      document.title = title;
    }

    if (scrollToTop && typeof window.scrollTo === "function") {
      try {
        window.scrollTo(0, 0);
      } catch {
        // ignore
      }
    }
  }

  const prev = container._vnode || null;
  if (prev) {
    unmount(prev);
    container._vnode = null;
  }

  render(vnode, container);
}

export { patch, mount, unmount, getFirstDomNode, getLastDomNode, moveVNode, patchChildren, commitEffects, cleanupEffects, updateComponentInstance };
