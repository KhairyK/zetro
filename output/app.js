/*! 
  * Zetro (C) 2026 Sholehuddin Khairy
  * License: Apache 2.0 (https://www.apache.org/licenses/LICENSE-2.0)
  * Zetro is a lightweight JavaScript library for building user interfaces.
  * It provides a simple and efficient way to create interactive web applications.
  * For more information, visit https://kyrt.my.id/l/ZetroDocs
*/
const g = { currentInstance: null, hookIndex: 0, instanceStack: [], frameStack: [] };
function he(e) {
  g.frameStack.push({ instance: g.currentInstance, hookIndex: g.hookIndex }), g.currentInstance = e, g.hookIndex = 0;
}
function ye() {
  const e = g.frameStack.pop() || null;
  g.currentInstance = e?.instance ?? null, g.hookIndex = e?.hookIndex ?? 0;
}
const A = /* @__PURE__ */ Symbol("Zetro.Text"), T = /* @__PURE__ */ Symbol("Zetro.Fragment");
function Ke(e) {
  return e != null && e !== false && e !== true;
}
function Ye(e) {
  return { type: A, value: String(e), el: null, key: null };
}
function Z(e) {
  if (!Ke(e)) return null;
  if (Array.isArray(e)) {
    const n = [], t = [...e].reverse();
    for (; t.length; ) {
      const o = t.pop(), r = Z(o);
      if (r != null) if (Array.isArray(r)) for (let l = r.length - 1; l >= 0; l--) t.push(r[l]);
      else n.push(r);
    }
    return n;
  }
  return typeof e == "string" || typeof e == "number" ? Ye(e) : e;
}
function L(e) {
  const n = Z(e);
  return n == null ? [] : Array.isArray(n) ? n : [n];
}
function ee(e, n) {
  if (n === void 0 || e === void 0 || !Array.isArray(e) || !Array.isArray(n) || e.length !== n.length) return true;
  for (let t = 0; t < e.length; t++) if (!Object.is(e[t], n[t])) return true;
  return false;
}
function en(e, n = null) {
  return !e || typeof e != "object" ? n : e.key ?? n;
}
function nn(e) {
  return e && e.type === A;
}
function tn(e) {
  return e && e.type === T;
}
const q = /* @__PURE__ */ new Set(), J = /* @__PURE__ */ new Set();
let D = false, F = false;
const on = typeof globalThis.requestAnimationFrame == "function" ? globalThis.requestAnimationFrame.bind(globalThis) : (e) => setTimeout(() => e(Date.now()), 0), rn = typeof globalThis.queueMicrotask == "function" ? globalThis.queueMicrotask.bind(globalThis) : (e) => Promise.resolve().then(e);
function H(e, n) {
  const t = Array.from(e);
  e.clear();
  for (const o of t) n(o);
}
function ln() {
  D || (D = true, on(() => {
    D = false, H(q, (e) => e()), ge();
  }));
}
function ge() {
  F || (F = true, rn(() => {
    F = false, H(J, (e) => e());
  }));
}
function me(e) {
  q.add(e), ln();
}
function be(e) {
  J.add(e), ge();
}
function sn() {
  D = false, F = false, H(q, (e) => e()), H(J, (e) => e());
}
function un() {
  return q.size > 0 || J.size > 0 || D || F;
}
const ne = /* @__PURE__ */ new Set(), cn = typeof globalThis.window < "u", ve = "__ZETRO_DEVTOOLS_EVENT__";
function te() {
  if (!globalThis.__ZETRO_DEVTOOLS__) {
    const e = { emit(n, t) {
      for (const o of ne) o({ event: n, payload: t });
      if (cn && typeof globalThis.window.dispatchEvent == "function") try {
        globalThis.window.dispatchEvent(new CustomEvent(ve, { detail: { event: n, payload: t } }));
      } catch {
      }
    }, subscribe(n) {
      return ne.add(n), () => ne.delete(n);
    } };
    globalThis.__ZETRO_DEVTOOLS__ = e;
  }
  return globalThis.__ZETRO_DEVTOOLS__;
}
function P(e, n) {
  te().emit(e, n);
}
function an(e) {
  return te().subscribe(e);
}
function x(e) {
  const n = Z(e);
  return Array.isArray(n) ? { type: T, props: { children: n }, key: null, el: null, start: null, end: null, instance: null } : n;
}
function ke(e, n) {
  return /^on[A-Z]/.test(e) && typeof n == "function";
}
function we(e, n, t, o) {
  if (n !== "children") {
    if (n === "className") {
      t == null || t === false ? e.removeAttribute("class") : e.setAttribute("class", t);
      return;
    }
    if (n === "style" && t && typeof t == "object") {
      for (const r in o || {}) r in t || (e.style[r] = "");
      for (const r in t) e.style[r] = t[r];
      return;
    }
    if (ke(n, t)) {
      const r = n.slice(2).toLowerCase();
      o && e.removeEventListener(r, o), e.addEventListener(r, t);
      return;
    }
    if (t === true) {
      e.setAttribute(n, "");
      return;
    }
    if (t == null || t === false) e.removeAttribute(n);
    else if (n in e && typeof t != "object") try {
      e[n] = t;
    } catch {
      e.setAttribute(n, t);
    }
    else e.setAttribute(n, t);
  }
}
function fn(e, n = {}, t = {}) {
  for (const o in n) if (o !== "children" && !(o in t)) {
    const r = n[o];
    if (ke(o, r)) e.removeEventListener(o.slice(2).toLowerCase(), r);
    else if (o === "className") e.removeAttribute("class");
    else if (o === "style" && r && typeof r == "object") for (const l in r) e.style[l] = "";
    else if (o in e) try {
      e[o] = typeof e[o] == "boolean" ? false : "";
    } catch {
      e.removeAttribute(o);
    }
    else e.removeAttribute(o);
  }
  for (const o in t) o !== "children" && (Object.is(n[o], t[o]) || we(e, o, t[o], n[o]));
}
function $(e) {
  return e = x(e), e ? e.type === A ? e.el : e.type === T ? e.start : (e.type, e.el) : null;
}
function Se(e) {
  return e = x(e), e ? e.type === A ? e.el : e.type === T ? e.end : typeof e.type == "function" ? Se(e.instance?.subTree || e.el) : e.el : null;
}
function Te(e, n) {
  return e = x(e), !e || n == null ? true : e.type === A || typeof e.type == "string" ? e.el?.nextSibling === n : typeof e.type == "function" ? Te(e.instance?.subTree || e, n) : e.type === T ? e.end?.nextSibling === n : e.el?.nextSibling === n;
}
function oe(e, n, t = null) {
  if (e = x(e), !(!e || Te(e, t))) {
    if (e.type === A || typeof e.type == "string") {
      const o = e.el;
      o && o !== t && n.insertBefore(o, t || null);
      return;
    }
    if (typeof e.type == "function") {
      oe(e.instance?.subTree || e, n, t);
      return;
    }
    if (e.type === T) {
      let o = e.start;
      const r = e.end?.nextSibling || null;
      for (; o && o !== r; ) {
        const l = o.nextSibling;
        o !== t && n.insertBefore(o, t || null), o = l;
      }
    }
  }
}
function pn(e, n, t) {
  const o = document.createTextNode(e.value);
  e.el = o, n.insertBefore(o, t || null), P("mount:text", { vnode: e });
}
function dn(e, n) {
  const t = n.el = e.el;
  t && t.nodeValue !== n.value && (t.nodeValue = n.value);
}
function hn(e, n, t) {
  const o = document.createElement(e.type);
  e.el = o;
  const r = e.props || {}, l = L(r.children);
  e.props = { ...r, children: l };
  for (const s in r) s !== "children" && we(o, s, r[s], void 0);
  for (const s of l) _(null, s, o, null);
  n.insertBefore(o, t || null), P("mount:element", { vnode: e });
}
function yn(e, n) {
  const t = n.el = e.el, o = L(e.props?.children), r = L(n.props?.children);
  e.props = { ...e.props || {}, children: o }, n.props = { ...n.props || {}, children: r }, fn(t, e.props || {}, n.props || {}), re(e, n, t, null);
}
function gn(e, n, t) {
  const o = document.createComment("Zetro.Fragment"), r = document.createComment("/Zetro.Fragment"), l = L(e.props?.children);
  e.props = { ...e.props || {}, children: l }, e.start = o, e.end = r, e.el = o, n.insertBefore(o, t || null), n.insertBefore(r, t || null);
  for (const s of l) _(null, s, n, r);
  P("mount:fragment", { vnode: e });
}
function mn(e, n) {
  n.start = e.start, n.end = e.end, n.el = e.el;
  const t = L(e.props?.children), o = L(n.props?.children);
  e.props = { ...e.props || {}, children: t }, n.props = { ...n.props || {}, children: o }, re(e, n, e.start.parentNode, e.end);
}
function Le(e) {
  if (!e.isUnmounted) for (const n of e.hooks) {
    if (!n || n.type !== "effect" || !n.changed && n.hasRun) continue;
    if (typeof n.cleanup == "function") try {
      n.cleanup();
    } catch (o) {
      setTimeout(() => {
        throw o;
      });
    }
    n.changed = false, n.deps = n.nextDeps, n.hasRun = true;
    const t = n.create?.();
    n.cleanup = typeof t == "function" ? t : null;
  }
}
function xe(e) {
  for (const n of e.hooks) if (!(!n || n.type !== "effect")) {
    if (typeof n.cleanup == "function") try {
      n.cleanup();
    } catch (t) {
      setTimeout(() => {
        throw t;
      });
    }
    n.cleanup = null, n.changed = false, n.hasRun = false;
  }
}
function E(e) {
  if (e = x(e), !!e) {
    if (e.type === A) {
      e.el?.remove?.(), P("unmount:text", { vnode: e });
      return;
    }
    if (e.type === T) {
      for (const n of L(e.props?.children)) E(n);
      e.start?.remove?.(), e.end?.remove?.(), P("unmount:fragment", { vnode: e });
      return;
    }
    if (typeof e.type == "function") {
      const n = e.instance;
      n && (E(n.subTree), xe(n), n.isUnmounted = true, P("unmount:component", { vnode: e }));
      return;
    }
    for (const n of L(e.props?.children)) E(n);
    e.el?.remove?.(), P("unmount:element", { vnode: e });
  }
}
function bn(e, n, t) {
  const o = { vnode: e, container: n, anchor: t, hooks: [], subTree: null, isMounted: false, isUnmounted: false, update: null };
  e.instance = o, o.update = () => {
    o.isUnmounted || Ae(o);
  }, he(o);
  try {
    const r = x(e.type(e.props || {}));
    o.subTree = r;
  } finally {
    ye();
  }
  _(null, o.subTree, n, t), e.el = $(o.subTree), o.isMounted = true, Pe(o), P("mount:component", { vnode: e });
}
function Ae(e) {
  if (e.isUnmounted) return;
  he(e);
  let n;
  try {
    n = x(e.vnode.type(e.vnode.props || {}));
  } finally {
    ye();
  }
  const t = e.subTree;
  e.subTree = n, _(t, n, e.container, e.anchor), e.vnode.el = $(n), Pe(e), P("update:component", { vnode: e.vnode });
}
function Pe(e) {
  e._effectJob || (e._effectJob = () => Le(e)), be(e._effectJob);
}
function vn(e, n, t, o) {
  const r = e.instance;
  n.instance = r, r.vnode = n, r.container = t, r.anchor = o, r.update();
}
function re(e, n, t, o = null) {
  const r = L(e.props?.children), l = L(n.props?.children);
  if (e.props = { ...e.props || {}, children: r }, n.props = { ...n.props || {}, children: l }, !(r.some((a) => a?.key != null) || l.some((a) => a?.key != null))) {
    const a = Math.min(r.length, l.length);
    for (let f = 0; f < a; f++) _(r[f], l[f], t, null);
    if (l.length > r.length) for (let f = a; f < l.length; f++) _(null, l[f], t, o);
    else if (r.length > l.length) for (let f = a; f < r.length; f++) E(r[f]);
    return;
  }
  const s = /* @__PURE__ */ new Map(), c = [];
  r.forEach((a, f) => {
    a?.key != null ? s.set(a.key, a) : c.push({ child: a, index: f });
  });
  const h = /* @__PURE__ */ new Set();
  let y = o, m = c.length - 1;
  for (let a = l.length - 1; a >= 0; a--) {
    const f = l[a];
    let b = null;
    if (f?.key != null && s.has(f.key)) b = s.get(f.key);
    else if (f?.key == null) {
      for (; m >= 0 && h.has(c[m].child); ) m--;
      m >= 0 && (b = c[m].child, m--);
    }
    b && h.add(b), _(b, f, t, y), oe(f, t, y), y = $(f);
  }
  for (const a of r) h.has(a) || E(a);
}
function _(e, n, t, o = null) {
  if (e = x(e), n = x(n), e !== n) {
    if (e == null) {
      W(n, t, o);
      return;
    }
    if (n == null) {
      E(e);
      return;
    }
    if (e.key !== n.key) {
      const r = $(e)?.nextSibling || o;
      E(e), W(n, t, r);
      return;
    }
    if (e.type !== n.type) {
      const r = $(e)?.nextSibling || o;
      E(e), W(n, t, r);
      return;
    }
    if (n.type === A) {
      dn(e, n);
      return;
    }
    if (n.type === T) {
      mn(e, n);
      return;
    }
    if (typeof n.type == "string") {
      yn(e, n);
      return;
    }
    typeof n.type == "function" && vn(e, n, t, o);
  }
}
function W(e, n, t = null) {
  if (e = x(e), !!e) {
    if (e.type === A) {
      pn(e, n, t);
      return;
    }
    if (e.type === T) {
      gn(e, n, t);
      return;
    }
    if (typeof e.type == "function") {
      bn(e, n, t);
      return;
    }
    hn(e, n, t);
  }
}
function le(e, n) {
  const t = n._vnode || null;
  _(t, e, n, null), n._vnode = x(e);
}
function Ee(e, n, t = {}) {
  const { url: o, title: r, state: l = null, replace: s = false, scrollToTop: c = true, historyMode: h = "auto" } = t, y = typeof window < "u";
  if (y) {
    const a = o ?? null;
    if (a && window.history) s ? window.history.replaceState(l, "", a) : window.history.pushState(l, "", a);
    else if (h === "replace" && window.history && y) try {
      window.history.replaceState(l, "", window.location?.href || "");
    } catch {
    }
    if (typeof r == "string" && typeof document < "u" && (document.title = r), c && typeof window.scrollTo == "function") try {
      window.scrollTo(0, 0);
    } catch {
    }
  }
  const m = n._vnode || null;
  m && (E(m), n._vnode = null), le(e, n);
}
const kn = { localesPath: "./locales", fallbackLocale: "en", supportedLocales: [], cacheStrategy: "stale-while-revalidate", ttlMs: 3e5 };
function d(e) {
  return String(e ?? "").trim().replaceAll("_", "-").toLowerCase();
}
function X(e) {
  return d(e).split("-")[0];
}
function Re(e) {
  return [...new Set(e.filter(Boolean))];
}
function G(e) {
  const n = d(e);
  if (!n) return [];
  const t = X(n);
  return Re([n, t]);
}
function wn(e, n = 3) {
  const t = [];
  let o = "", r = 0;
  for (let l = 0; l < e.length; l++) {
    const s = e[l];
    if (s === "{" && r++, s === "}" && r--, s === "," && r === 0 && t.length < n - 1) {
      t.push(o.trim()), o = "";
      continue;
    }
    o += s;
  }
  return t.push(o.trim()), t;
}
function _e(e, n) {
  let t = 0;
  for (let o = n; o < e.length; o++) if (e[o] === "{" && t++, e[o] === "}" && t--, t === 0) return { content: e.slice(n + 1, o), end: o };
  return null;
}
function Sn(e) {
  const n = {};
  let t = 0;
  for (; t < e.length; ) {
    for (; t < e.length && /\s/.test(e[t]); ) t++;
    if (t >= e.length) break;
    let o = "";
    for (; t < e.length && !/\s|\{/.test(e[t]); ) o += e[t], t++;
    for (; t < e.length && /\s/.test(e[t]); ) t++;
    if (e[t] !== "{") break;
    const r = _e(e, t);
    if (!r) break;
    n[o] = r.content, t = r.end + 1;
  }
  return n;
}
function je(e, n) {
  if (!e || typeof e != "object") return;
  if (!n.includes(".")) return e[n];
  const t = n.split(".");
  let o = e;
  for (const r of t) {
    if (!o || typeof o != "object") return;
    o = o[r];
  }
  return o;
}
function Ie(e, n, t) {
  const o = n.map(d).filter(Boolean);
  for (const r of e) {
    const l = d(r);
    if (!l) continue;
    if (o.length === 0 || o.includes(l)) return l;
    const s = X(l), c = o.find((h) => X(h) === s);
    if (c) return c;
  }
  return d(t);
}
function se(e = [], n = "en") {
  const t = [];
  return typeof navigator < "u" && (Array.isArray(navigator.languages) && t.push(...navigator.languages), navigator.language && t.push(navigator.language)), Ie(t, e, n);
}
function Me(e, n = {}, t = "en") {
  if (typeof e == "function") return String(e(n));
  if (typeof e != "string") return String(e ?? "");
  function o(l) {
    let s = "", c = 0;
    for (; c < l.length; ) {
      const h = l[c];
      if (h !== "{") {
        s += h, c++;
        continue;
      }
      const y = _e(l, c);
      if (!y) {
        s += h, c++;
        continue;
      }
      s += r(y.content.trim()), c = y.end + 1;
    }
    return s;
  }
  function r(l) {
    const s = wn(l, 3);
    if (s.length === 1) {
      const S = s[0].trim(), M = n?.[S];
      return M == null ? `{${l}}` : String(M);
    }
    const [c, h, ...y] = s, m = c.trim(), a = h.trim(), f = n?.[m], b = Sn(y.join(","));
    if (a === "plural") {
      const S = Number(f), M = `=${S}`, I = b[M] ?? b[new Intl.PluralRules(t).select(Number.isFinite(S) ? S : 0)] ?? b.other;
      return I == null ? `{${l}}` : o(String(I)).replaceAll("#", String(f ?? 0));
    }
    if (a === "select") {
      const S = b[String(f)] ?? b.other;
      return S == null ? `{${l}}` : o(String(S));
    }
    return `{${l}}`;
  }
  return o(e);
}
function ue(e) {
  return e !== null && typeof e == "object" && !Array.isArray(e);
}
function Tn(e, n) {
  return Re([...G(e), ...G(n)]);
}
function $e(e = {}) {
  const n = { ...kn, ...e }, t = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Set(), l = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map();
  let c = se(n.supportedLocales, n.fallbackLocale), h = false, y = null;
  function m() {
    for (const u of r) u(c);
  }
  function a(u) {
    return r.add(u), () => r.delete(u);
  }
  function f() {
    return c;
  }
  function b() {
    return h;
  }
  function S(u) {
    return `${String(n.localesPath || "./locales").replace(/\/+$/, "")}/${d(u)}.json`;
  }
  function M(u) {
    const i = d(u);
    return t.has(i) ? { data: t.get(i), updatedAt: o.get(i)?.updatedAt ?? 0 } : null;
  }
  function I(u, i, p = null) {
    const k = d(u), v = ue(i) ? i : {}, R = Date.now();
    if (t.set(k, v), o.set(k, { updatedAt: R }), p) {
      const z = d(p);
      t.set(z, v), o.set(z, { updatedAt: R });
    }
    return v;
  }
  function Ze(u) {
    const i = d(u), p = o.get(i);
    return p ? !Number.isFinite(n.ttlMs) || n.ttlMs <= 0 ? false : Date.now() - p.updatedAt > n.ttlMs : true;
  }
  async function fe(u) {
    const i = d(u), p = Tn(i, n.fallbackLocale);
    for (const R of p) {
      const z = S(R);
      try {
        const de = await fetch(z, { cache: "no-cache" });
        if (!de.ok) continue;
        const Y = await de.json();
        if (!ue(Y)) continue;
        return I(i, Y, R !== i ? R : null), Y;
      } catch {
      }
    }
    const k = d(n.fallbackLocale), v = t.get(k);
    return v ? (I(i, v, k), v) : (I(i, {}), {});
  }
  async function j(u, { force: i = false } = {}) {
    const p = d(u);
    if (!p) return {};
    const k = M(p), v = n.cacheStrategy;
    if (!i && k && v !== "network-first") return v === "stale-while-revalidate" && Ze(p) && !s.has(p) && s.set(p, fe(p).finally(() => s.delete(p))), k.data;
    if (l.has(p)) return l.get(p);
    const R = (async () => await fe(p))().finally(() => l.delete(p));
    return l.set(p, R), R;
  }
  async function qe() {
    return y || (y = (async () => (c = se(n.supportedLocales, n.fallbackLocale), await j(n.fallbackLocale), await j(c), h = true, m(), c))(), y);
  }
  async function Je(u) {
    return c = Ie(G(u), n.supportedLocales, n.fallbackLocale) || d(n.fallbackLocale), await j(c), h = true, m(), c;
  }
  function pe(u, i = {}) {
    const p = t.get(c) || {}, k = t.get(d(n.fallbackLocale)) || {}, v = je(p, u) ?? je(k, u);
    return v == null ? u : Me(v, i, c);
  }
  async function He(u, i = {}) {
    return await j(c), await j(n.fallbackLocale), pe(u, i);
  }
  async function We(u = []) {
    const i = Array.isArray(u) ? u : [u];
    await Promise.all(i.map((p) => j(p)));
  }
  function Xe(u) {
    const i = d(u);
    i && (l.has(i) || s.has(i) || s.set(i, j(i).finally(() => s.delete(i))));
  }
  function Ge(u) {
    if (!u) {
      t.clear(), o.clear();
      return;
    }
    const i = d(u);
    t.delete(i), o.delete(i);
  }
  function Qe(u) {
    return t.has(d(u));
  }
  return { init: qe, preload: We, warm: Xe, loadLocale: j, setLocale: Je, getLocale: f, isReady: b, hasLocale: Qe, subscribe: a, setMessages(u, i) {
    const p = d(u), k = ue(i) ? i : {};
    I(p, k), m();
  }, clearCache: Ge, detectBrowserLocale: () => se(n.supportedLocales, n.fallbackLocale), t: pe, tAsync: He, _internal: { normalizeLocale: d, baseLocale: X, formatMessage: Me, resolveFileUrl: S, localeCandidates: G } };
}
function Q(e) {
  if (!g.currentInstance) throw new Error(`${e} must be called inside a component`);
  return g.currentInstance;
}
function V(e) {
  const n = Q("US/useState"), t = n.hooks, o = g.hookIndex++;
  (t[o] === void 0 || t[o].type !== "state") && (t[o] = { type: "state", value: typeof e == "function" ? e() : e });
  const r = (l) => {
    const s = t[o], c = typeof l == "function" ? l(s.value) : l;
    Object.is(s.value, c) || (s.value = c, me(n.update));
  };
  return [t[o].value, r];
}
function Oe(e) {
  const n = Q("UR/useRef").hooks, t = g.hookIndex++;
  return (n[t] === void 0 || n[t].type !== "ref") && (n[t] = { type: "ref", current: e }), n[t];
}
function Ce(e, n) {
  const t = Q("UM/useMemo").hooks, o = g.hookIndex++, r = t[o];
  if (!r || r.type !== "memo" || ee(r.deps, n)) {
    const l = e();
    return t[o] = { type: "memo", value: l, deps: n }, l;
  }
  return r.value;
}
function ie(e, n) {
  const t = Q("UE/useEffect").hooks, o = g.hookIndex++, r = t[o];
  if (!r || r.type !== "effect") {
    t[o] = { type: "effect", create: e, deps: n, nextDeps: n, cleanup: null, changed: true, hasRun: false };
    return;
  }
  r.create = e, r.nextDeps = n, r.changed = ee(r.deps, n);
}
const w = $e({ localesPath: "./locales", fallbackLocale: "en" });
function Ne() {
  const [, e] = V(0), [n, t] = V(w.getLocale()), [o, r] = V(w.isReady());
  return ie(() => {
    const l = w.subscribe(() => {
      t(w.getLocale()), r(w.isReady()), e((s) => s + 1);
    });
    return w.init(), l;
  }, []), { t: w.t, locale: n, ready: o, setLocale: w.setLocale, loadLocale: w.loadLocale, preload: w.preload, setMessages: w.setMessages, detectBrowserLocale: w.detectBrowserLocale };
}
function Ln() {
  g.hookIndex = 0;
}
const B = (e, n, t) => ({ type: e, props: n || {}, key: t ?? null, el: null, instance: null }), De = B, U = { Fragment: T, createVNode: B, h: De, jsx: B, jsxs: B, render: le, renderNewPage: Ee, useState: V, useEffect: ie, useMemo: Ce, useRef: Oe, useI18n: Ne }, xn = U.jsx, An = U.jsxs, O = (e) => typeof e == "function";
function ce(e) {
  if (!e) return null;
  if (O(e)) {
    const n = e();
    return n && typeof n == "object" ? n : null;
  }
  return typeof e == "object" ? e : null;
}
function K(e = []) {
  return e.flatMap((n) => {
    const t = ce(n);
    return t ? [t] : [];
  });
}
function C(...e) {
  return K(e.flat());
}
function Fe(e = {}) {
  return { name: "zetro-compiler", mode: "development", jsxRuntime: "automatic", jsxImportSource: "zetro", sourcemap: true, minify: false, treeShaking: true, react: false, reactRefresh: false, rollupPlugins: [], esbuildPlugins: [], define: {}, ...e };
}
function N(e = {}) {
  const n = Fe(e), t = K(n.rollupPlugins), o = K(n.esbuildPlugins);
  return { ...n, rollupPlugins: t, esbuildPlugins: o };
}
function Pn(e = {}) {
  const n = N(e);
  return { ...n, rollupPlugins: C(n.rollupPlugins, n.react && n.reactPlugin, n.reactRefresh && n.reactRefreshPlugin) };
}
function En(...e) {
  return C(...e);
}
function Rn(...e) {
  return C(...e);
}
function Ve(e = {}) {
  const n = N(e);
  return { input: n.input ?? "src/index.js", treeshake: n.treeShaking, plugins: C(n.rollupPlugins, n.plugins, n.react && n.reactPlugin, n.reactRefresh && n.reactRefreshPlugin) };
}
function Be(e = {}) {
  const n = N(e);
  return { file: n.file ?? "dist/zetro.esm.js", format: n.format ?? "esm", sourcemap: n.sourcemap, exports: "named" };
}
function Ue(e = {}) {
  const n = N(e);
  return { jsx: n.jsxRuntime, jsxImportSource: n.jsxImportSource, minify: n.minify, sourcemap: n.sourcemap, treeShaking: n.treeShaking, define: n.define, plugins: C(n.esbuildPlugins, n.esbuildPlugin) };
}
function ae(e, n) {
  const t = ce(n);
  return t && e.push(t), e;
}
function ze() {
  const e = [], n = [];
  return { rollupPlugins: e, esbuildPlugins: n, useRollup(t) {
    return ae(e, t);
  }, useEsbuild(t) {
    return ae(n, t);
  }, getRollupPlugins() {
    return [...e];
  }, getEsbuildPlugins() {
    return [...n];
  } };
}
function _n(e) {
  return !!(e && typeof e == "object" && (O(e.transform) || O(e.resolveId) || O(e.load) || O(e.setup) || O(e.name)));
}
function jn(e = {}) {
  const n = N(e), t = ze();
  for (const o of n.rollupPlugins) t.useRollup(o);
  for (const o of n.esbuildPlugins) t.useEsbuild(o);
  return { ...n, registry: t, rollup: { input: Ve(n), output: Be(n) }, esbuild: Ue(n) };
}

function Button({ text }) {
  return /* @__PURE__ */ xn("button", { className: "bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded", children: text });
}
function Card({ title, description }) {
  return /* @__PURE__ */ An("div", { className: "max-w-sm rounded overflow-hidden shadow-lg", children: [
    /* @__PURE__ */ An("div", { className: "px-6 py-4", children: [
      /* @__PURE__ */ xn("div", { className: "font-bold text-xl mb-2", children: title }),
      /* @__PURE__ */ xn("p", { className: "text-gray-700 text-base", children: description })
    ] }),
    /* @__PURE__ */ xn("div", { className: "px-6 pt-4 pb-2", children: /* @__PURE__ */ xn(Button, { text: "Learn More" }) })
  ] });
}
function App() {
  return /* @__PURE__ */ An("div", { className: "container mx-auto p-4", children: [
    /* @__PURE__ */ xn("h1", { className: "text-3xl font-bold mb-4", children: "Zetro Example" }),
    /* @__PURE__ */ xn(
      Card,
      {
        title: "Card Title",
        description: "This is a description of the card."
      }
    )
  ] });
}
U.render(/* @__PURE__ */ xn(App, {}), document.getElementById("app"));
//# sourceMappingURL=app.js.map
