import assert from 'node:assert/strict';
import {
  runtime,
  h,
  render,
  renderNewPage,
  flushAllNow,
  useState,
  useEffect,
  useMemo,
  useRef,
  createI18n,
} from '../src/index.js';

class BaseNode {
  constructor() {
    this.parentNode = null;
    this.childNodes = [];
  }

  get firstChild() {
    return this.childNodes[0] || null;
  }

  get nextSibling() {
    if (!this.parentNode) return null;
    const list = this.parentNode.childNodes;
    const idx = list.indexOf(this);
    return idx >= 0 ? list[idx + 1] || null : null;
  }

  appendChild(node) {
    return this.insertBefore(node, null);
  }

  insertBefore(node, anchor) {
    if (node.parentNode) node.parentNode.removeChild(node);
    const idx = anchor == null ? this.childNodes.length : this.childNodes.indexOf(anchor);
    const pos = idx < 0 ? this.childNodes.length : idx;
    this.childNodes.splice(pos, 0, node);
    node.parentNode = this;
    return node;
  }

  removeChild(node) {
    const idx = this.childNodes.indexOf(node);
    if (idx >= 0) {
      this.childNodes.splice(idx, 1);
      node.parentNode = null;
    }
    return node;
  }

  remove() {
    if (this.parentNode) this.parentNode.removeChild(this);
  }

  get textContent() {
    return this.childNodes.map((c) => c.textContent).join('');
  }

  set textContent(value) {
    this.childNodes = [];
    if (value !== '' && value != null) {
      this.appendChild(document.createTextNode(String(value)));
    }
  }
}

class ElementNode extends BaseNode {
  constructor(tag) {
    super();
    this.tagName = tag.toUpperCase();
    this.attributes = new Map();
    this.style = {};
    this._listeners = new Map();
    this.value = '';
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  removeAttribute(name) {
    this.attributes.delete(name);
  }

  addEventListener(name, fn) {
    this._listeners.set(name, fn);
  }

  removeEventListener(name, fn) {
    const current = this._listeners.get(name);
    if (!fn || current === fn) this._listeners.delete(name);
  }

  getAttribute(name) {
    return this.attributes.has(name) ? this.attributes.get(name) : null;
  }

  get textContent() {
    return super.textContent;
  }
}

class TextNode extends BaseNode {
  constructor(value) {
    super();
    this.nodeValue = String(value);
  }

  get textContent() {
    return this.nodeValue;
  }

  set textContent(value) {
    this.nodeValue = String(value);
  }
}

class CommentNode extends BaseNode {
  constructor(value) {
    super();
    this.nodeValue = String(value);
  }

  get textContent() {
    return '';
  }

  set textContent(_) {}
}

class DocumentMock {
  constructor() {
    this.body = new ElementNode('body');
    this.title = '';
  }

  createElement(tag) {
    return new ElementNode(tag);
  }

  createTextNode(value) {
    return new TextNode(value);
  }

  createComment(value) {
    return new CommentNode(value);
  }
}

const document = new DocumentMock();
globalThis.document = document;
globalThis.window = {
  history: {
    calls: [],
    pushState(state, title, url) {
      this.calls.push(['push', state, title, url]);
    },
    replaceState(state, title, url) {
      this.calls.push(['replace', state, title, url]);
    },
  },
  location: { href: 'https://example.test/' },
  scrollTo(x, y) {
    this.lastScroll = [x, y];
  },
  dispatchEvent() {},
};

globalThis.CustomEvent = class CustomEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.detail = init.detail;
  }
};

try { Object.defineProperty(globalThis, 'navigator', { value: undefined, configurable: true, writable: true }); } catch {}

function rootContainer() {
  const el = document.createElement('div');
  document.body.appendChild(el);
  return el;
}

function serialize(node) {
  if (!node) return '';
  if (node instanceof TextNode) return node.nodeValue;
  if (node instanceof CommentNode) return `<!--${node.nodeValue}-->`;
  const attrs = [...node.attributes.entries()]
    .map(([k, v]) => `${k}="${v}"`)
    .join(' ');
  const start = attrs ? `<${node.tagName.toLowerCase()} ${attrs}>` : `<${node.tagName.toLowerCase()}>`;
  return `${start}${node.childNodes.map(serialize).join('')}</${node.tagName.toLowerCase()}>`;
}

async function run() {
  // 1) currentInstance cleanup on thrown render
  {
    const container = rootContainer();
    function Boom() {
      useState(1);
      throw new Error('boom');
    }

    let threw = false;
    try {
      render(h(Boom, {}), container);
    } catch (err) {
      threw = true;
      assert.equal(err.message, 'boom');
    }
    assert.equal(threw, true);
    assert.equal(runtime.currentInstance, null);
    assert.equal(runtime.frameStack.length, 0);
  }

  // 2) render + renderNewPage + cleanup
  {
    const container = rootContainer();
    let mounted = 0;
    let cleaned = 0;

    function PageOne() {
      useEffect(() => {
        mounted++;
        return () => {
          cleaned++;
        };
      }, []);
      return h('div', { id: 'one', children: 'Page 1' });
    }

    function PageTwo() {
      useEffect(() => {
        mounted++;
        return () => {
          cleaned++;
        };
      }, []);
      return h('div', { id: 'two', children: 'Page 2' });
    }

    render(h(PageOne, {}), container);
    flushAllNow();
    assert.equal(mounted, 1);
    assert.equal(cleaned, 0);
    assert.equal(serialize(container), '<div><div id="one">Page 1</div></div>');

    renderNewPage(h(PageTwo, {}), container, { url: '/two', title: 'Two' });
    flushAllNow();
    assert.equal(cleaned, 1);
    assert.equal(mounted, 2);
    assert.equal(document.title, 'Two');
    assert.equal(window.history.calls.at(-1)[0], 'push');
    assert.equal(window.history.calls.at(-1)[3], '/two');
    assert.equal(serialize(container), '<div><div id="two">Page 2</div></div>');
  }

  // 3) hook stability: useMemo and useRef
  {
    const container = rootContainer();
    const seen = [];

    function MemoRefDemo({ value }) {
      const ref = useRef(0);
      const memo = useMemo(() => ({ stamp: value * 2 }), [value]);
      ref.current += 1;
      seen.push({ current: ref.current, stamp: memo.stamp });
      return h('div', { children: `v:${memo.stamp}` });
    }

    render(h(MemoRefDemo, { value: 2 }), container);
    flushAllNow();
    render(h(MemoRefDemo, { value: 2 }), container);
    flushAllNow();
    assert.deepEqual(seen, [
      { current: 1, stamp: 4 },
      { current: 2, stamp: 4 },
    ]);
    assert.equal(serialize(container), '<div><div>v:4</div></div>');
  }

  // 4) i18n exact locale cache and switching
  {
    const calls = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      calls.push(url);
      const map = {
        './locales/en.json': { ok: true, json: async () => ({ greeting: 'hello' }) },
        './locales/id-id.json': { ok: true, json: async () => ({ greeting: 'halo-ID' }) },
        './locales/id.json': { ok: true, json: async () => ({ greeting: 'halo' }) },
      };
      return map[url] || { ok: false, status: 404, json: async () => ({}) };
    };

    const i18n = createI18n({ localesPath: './locales', fallbackLocale: 'en' });
    await i18n.init();
    assert.equal(i18n.t('greeting'), 'hello');

    await i18n.setLocale('id-ID');
    assert.equal(i18n.t('greeting'), 'halo-ID');
    const afterIdId = calls.slice();
    await i18n.setLocale('id');
    assert.equal(i18n.t('greeting'), 'halo');
    await i18n.setLocale('id');
    assert.deepEqual(calls, afterIdId.concat(['./locales/id.json']));

    globalThis.fetch = originalFetch;
  }

  // 5) i18n fallback when exact locale file is missing
  {
    const calls = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      calls.push(url);
      const map = {
        './locales/en.json': { ok: true, json: async () => ({ greeting: 'hello' }) },
        './locales/id.json': { ok: true, json: async () => ({ greeting: 'halo-base' }) },
      };
      return map[url] || { ok: false, status: 404, json: async () => ({}) };
    };

    const i18n = createI18n({ localesPath: './locales', fallbackLocale: 'en' });
    await i18n.init();
    await i18n.setLocale('id-ID');
    assert.equal(i18n.t('greeting'), 'halo-base');
    assert.ok(calls.includes('./locales/id-id.json'));
    assert.ok(calls.includes('./locales/id.json'));

    globalThis.fetch = originalFetch;
  }

  console.log('all tests passed');
}

run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
