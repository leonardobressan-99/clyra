/* Clyra UI web components.
 *
 * Each element renders the exact markup the Clyra app uses, in the light DOM,
 * so tokens.css and styles.css style it with no extra CSS. The host element
 * itself is display: contents, so it never changes layout.
 *
 *   <clyra-button variant="primary" icon="chat">Ask Clyra</clyra-button>
 *   <clyra-pill tone="ok" dot>healthy</clyra-pill>
 *   <clyra-field label="Host" mono placeholder="db.example.com"></clyra-field>
 *   <clyra-card eyebrow="System status" heading="All systems normal">…</clyra-card>
 */

const TAGS = ['clyra-button', 'clyra-pill', 'clyra-field', 'clyra-card'];
if (!document.querySelector('style[data-clyra-ui]')) {
  const s = document.createElement('style');
  s.dataset.clyraUi = '';
  s.textContent = `${TAGS.join(',')}{display:contents}`;
  document.head.appendChild(s);
}

const svg = (name, size) => {
  const t = document.createElement('template');
  t.innerHTML = icon(name, size);
  return t.content.firstElementChild;
};
let uid = 0;
const nextId = (p) => `${p}-${++uid}`;

/** Base: keeps the author's child nodes and re-renders when attributes change. */
class ClyraElement extends HTMLElement {
  connectedCallback() {
    if (!this._content) this._content = [...this.childNodes];
    this._ready = true;
    this.render();
  }
  attributeChangedCallback() { if (this._ready) this.render(); }
  bool(name) { return this.hasAttribute(name) && this.getAttribute(name) !== 'false'; }
}

/* ---------- Button ---------- */
const BUTTON_VARIANTS = ['primary', 'accent', 'ghost', 'danger'];
class ClyraButton extends ClyraElement {
  static observedAttributes = ['variant', 'size', 'icon', 'block', 'disabled', 'href', 'type', 'label'];
  render() {
    const href = this.getAttribute('href');
    let el = this._el;
    if (!el || (href ? el.tagName !== 'A' : el.tagName !== 'BUTTON')) {
      el = document.createElement(href ? 'a' : 'button');
      this.replaceChildren(el);
      this._el = el;
    }
    const variant = this.getAttribute('variant');
    const cls = ['btn'];
    if (this.getAttribute('size') === 'sm') cls.push('sm');
    if (BUTTON_VARIANTS.includes(variant)) cls.push(variant);
    if (this.bool('block')) cls.push('block');
    el.className = cls.join(' ');
    if (href) el.setAttribute('href', href);
    else { el.type = this.getAttribute('type') || 'button'; el.disabled = this.bool('disabled'); }
    const label = this.getAttribute('label');
    if (label) el.setAttribute('aria-label', label); else el.removeAttribute('aria-label');
    const ic = this.getAttribute('icon');
    el.replaceChildren(...(ic ? [svg(ic, this.getAttribute('size') === 'sm' ? 13 : 14)] : []), ...this._content);
  }
  focus(o) { this._el?.focus(o); }
  get disabled() { return this.bool('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
}

/* ---------- Pill ---------- */
const PILL_TONES = ['ok', 'warn', 'err', 'live', 'info', 'ghost'];
class ClyraPill extends ClyraElement {
  static observedAttributes = ['tone', 'dot'];
  render() {
    const tone = this.getAttribute('tone');
    const el = this._el || (this._el = document.createElement('span'));
    el.className = PILL_TONES.includes(tone) ? `pill ${tone}` : 'pill';
    const nodes = [];
    if (this.bool('dot')) {
      const d = document.createElement('span');
      d.className = tone && tone !== 'ghost' && tone !== 'info' ? `dot ${tone}` : 'dot';
      nodes.push(d);
    }
    el.replaceChildren(...nodes, ...this._content);
    if (el.parentNode !== this) this.replaceChildren(el);
  }
}

/* ---------- Field ---------- */
class ClyraField extends ClyraElement {
  static observedAttributes = ['label', 'hint', 'name', 'value', 'placeholder', 'type', 'mono', 'full', 'multiline', 'disabled', 'required', 'readonly', 'autocomplete'];
  render() {
    const multi = this.bool('multiline');
    if (!this._wrap || (multi ? this._input.tagName !== 'TEXTAREA' : this._input.tagName !== 'INPUT')) {
      const prev = this._input?.value;
      this._wrap = document.createElement('div');
      this._labelEl = document.createElement('label');
      this._input = document.createElement(multi ? 'textarea' : 'input');
      this._input.id = this._input.id || nextId('clyra-field');
      this._labelEl.htmlFor = this._input.id;
      this._hint = document.createElement('div');
      this._hint.className = 'hint';
      this._hint.id = this._input.id + '-hint';
      if (prev != null) this._input.value = prev;
      else if (this.hasAttribute('value')) this._input.value = this.getAttribute('value');
      this._wrap.append(this._labelEl, this._input);
      this.replaceChildren(this._wrap);
    }
    const i = this._input;
    this._wrap.className = this.bool('full') ? 'field full' : 'field';
    this._labelEl.textContent = this.getAttribute('label') || '';
    i.className = (multi ? 'textarea' : 'input') + (this.bool('mono') ? ' mono' : '');
    if (!multi) i.type = this.getAttribute('type') || 'text';
    for (const a of ['name', 'placeholder', 'autocomplete']) {
      const v = this.getAttribute(a);
      if (v == null) i.removeAttribute(a); else i.setAttribute(a, v);
    }
    i.disabled = this.bool('disabled');
    i.required = this.bool('required');
    i.readOnly = this.bool('readonly');
    const hint = this.getAttribute('hint');
    if (hint) {
      this._hint.textContent = hint;
      i.setAttribute('aria-describedby', this._hint.id);
      if (!this._hint.isConnected) this._wrap.append(this._hint);
    } else { this._hint.remove(); i.removeAttribute('aria-describedby'); }
  }
  attributeChangedCallback(name, old, val) {
    if (name === 'value' && this._input && old !== val) this._input.value = val ?? '';
    super.attributeChangedCallback();
  }
  get value() { return this._input ? this._input.value : (this.getAttribute('value') || ''); }
  set value(v) { if (this._input) this._input.value = v; else this.setAttribute('value', v); }
  get input() { return this._input; }
  focus(o) { this._input?.focus(o); }
}

/* ---------- Card ---------- */
class ClyraCard extends ClyraElement {
  static observedAttributes = ['eyebrow', 'heading', 'level', 'pad'];
  render() {
    const take = (slot) => this._content.filter((n) => n.nodeType === 1 && n.getAttribute('slot') === slot);
    const actions = take('actions'), foot = take('foot');
    const body = this._content.filter((n) => !actions.includes(n) && !foot.includes(n));
    const card = document.createElement('div');
    const eyebrow = this.getAttribute('eyebrow'), heading = this.getAttribute('heading');
    const pad = this.bool('pad');
    card.className = pad ? 'card pad' : 'card';
    if (eyebrow || heading || actions.length) {
      const head = document.createElement('div');
      head.className = 'card-head';
      const t = document.createElement('div');
      if (eyebrow) { const e = document.createElement('div'); e.className = 'eyebrow'; e.textContent = eyebrow; t.append(e); }
      if (heading) { const h = document.createElement(this.getAttribute('level') === '2' ? 'h2' : 'h3'); h.textContent = heading; t.append(h); }
      head.append(t, ...actions);
      card.append(head);
    }
    if (pad) card.append(...body);
    else if (body.some((n) => n.nodeType === 1 || n.textContent.trim())) {
      const b = document.createElement('div');
      b.className = 'card-body';
      b.append(...body);
      card.append(b);
    }
    if (foot.length) {
      const f = document.createElement('div');
      f.className = 'card-foot';
      f.append(...foot);
      card.append(f);
    }
    this.replaceChildren(card);
  }
}

const DEFS = { 'clyra-button': ClyraButton, 'clyra-pill': ClyraPill, 'clyra-field': ClyraField, 'clyra-card': ClyraCard };
for (const [tag, cls] of Object.entries(DEFS)) if (!customElements.get(tag)) customElements.define(tag, cls);
window.ClyraUI = { ...DEFS, icon, ICONS };
