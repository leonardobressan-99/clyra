/* ==========================================================================
   Clyra Design System · docs site
   Hash router, page content, live examples, configurators, search.
   Examples use the product's real classes and stylesheets; the larger ones
   are markup captured from the running app (captured.js).
   ========================================================================== */
(() => {
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = (n, s = 16, w = 1.7) => window.icon(n, s, w);
const C = window.CAPTURED || {};
const root = document.documentElement;
const tok = (name) => getComputedStyle(root).getPropertyValue(name).trim();

/* ---------- Toasts (same markup as the app) ---------- */
function toast(title, sub = '', kind = 'info') {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="t-ico ${kind}">${I(kind === 'ok' ? 'check' : kind === 'err' ? 'alert' : 'spark', 13, 2.2)}</span><p><strong>${esc(title)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</p><button aria-label="Dismiss">${I('x', 14)}</button>`;
  const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 250); };
  el.querySelector('button').onclick = kill;
  $('#toasts').appendChild(el);
  setTimeout(kill, 3200);
}
async function copy(text, label = 'Copied') {
  try { await navigator.clipboard.writeText(text); } catch (e) { /* blocked in some previews */ }
  toast(label, text.length > 48 ? text.slice(0, 48) + '…' : text, 'ok');
}

/* ---------- Code formatting ---------- */
function pretty(html) {
  const src = html.replace(/<svg[\s\S]*?<\/svg>/g, '<svg class="icon">…</svg>').replace(/\s+/g, ' ').replace(/>\s+</g, '><').trim();
  const VOID = /^(input|br|img|hr|meta|link)$/i;
  const INLINE = /^(b|i|small|span|kbd|code|strong|em|svg)$/i;
  let out = '', depth = 0, i = 0;
  const pad = () => '  '.repeat(Math.max(0, depth));
  while (i < src.length) {
    if (src[i] === '<') {
      const end = src.indexOf('>', i);
      const tag = src.slice(i, end + 1);
      const name = (tag.match(/^<\/?([a-z0-9-]+)/i) || [])[1] || '';
      const closing = tag.startsWith('</');
      if (INLINE.test(name)) {
        // keep short inline elements on the same line as their text
        const close = src.indexOf(`</${name}>`, end);
        if (!closing && close > -1 && close - end < 90 && !src.slice(end + 1, close).includes('<div')) {
          const chunk = src.slice(i, close + name.length + 3);
          out += (out.endsWith('\n') || !out ? pad() : '') + chunk;
          i = close + name.length + 3; continue;
        }
      }
      if (closing) { depth--; out += (out.endsWith('\n') ? pad() : '\n' + pad()) + tag + '\n'; }
      else { out += (out.endsWith('\n') || !out ? pad() : '\n' + pad()) + tag; if (!VOID.test(name) && !tag.endsWith('/>')) depth++; out += '\n'; }
      i = end + 1;
    } else {
      const next = src.indexOf('<', i);
      const text = src.slice(i, next < 0 ? undefined : next).trim();
      if (text) out += (out.endsWith('\n') ? pad() : '') + text + '\n';
      i = next < 0 ? src.length : next;
    }
  }
  return out.replace(/\n{2,}/g, '\n').trim();
}
const hl = (code) => esc(code)
  .replace(/(&lt;\/?)([a-z0-9-]+)/gi, '$1<span class="t">$2</span>')
  .replace(/([a-z-]+)=(&quot;[^&]*?&quot;)/gi, '<span class="a">$1</span>=<span class="s">$2</span>')
  .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="c">$1</span>');

/* ---------- Building blocks ---------- */
const CODES = [];
function example(title, desc, html, o = {}) {
  const id = CODES.push(o.code || pretty(html)) - 1;
  return `<div class="dsx-example" id="${o.anchor || ''}">
    <div class="dsx-example-head"><div><h3>${title}</h3>${desc ? `<p>${desc}</p>` : ''}</div><span class="spacer"></span>${o.tag ? `<span class="tag">${o.tag}</span>` : ''}</div>
    <div class="dsx-stage ${o.stage || ''}" ${o.style ? `style="${o.style}"` : ''}>${html}</div>
    <div class="dsx-example-foot"><button class="btn sm ghost" data-ds="code">${I('code', 14)}Show code</button><button class="btn sm ghost" data-ds="copy" data-i="${id}">${I('copy', 14)}Copy</button></div>
    <div class="dsx-code"><pre class="dsx-pre">${hl(CODES[id])}</pre></div>
  </div>`;
}
const section = (title, body, intro = '') => `<section class="dsx-section"><h2>${title}</h2>${intro ? `<p>${intro}</p>` : ''}${body}</section>`;
const list = (items) => `<ul class="dsx-list">${items.map((x) => `<li><span>${x}</span></li>`).join('')}</ul>`;
const table = (head, rows) => `<table class="dsx-table"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const dd = (doHtml, doText, dontHtml, dontText) => `<div class="dsx-dd"><div class="do"><h5><i></i>Do</h5><div class="dsx-stage">${doHtml}</div><p>${doText}</p></div><div class="dont"><h5><i></i>Don’t</h5><div class="dsx-stage">${dontHtml}</div><p>${dontText}</p></div></div>`;
const cap = (k, fallback = '') => C[k] || fallback;
const logo = (cls = '') => `<span class="brand-mark ${cls}" aria-hidden="true"><i></i><i></i><i></i></span>`;

/* ---------- Small components (same markup the app renders) ---------- */
const B = (label, cls = '', o = {}) => `<button class="btn ${cls}"${o.disabled ? ' disabled' : ''}>${o.ico ? I(o.ico, 14) : ''}${label}${o.kbd ? ` <kbd>${o.kbd}</kbd>` : ''}</button>`;
const pill = (text, cls = '', dot = '') => `<span class="pill ${cls}">${dot ? `<span class="dot ${dot}"></span>` : ''}${text}</span>`;
const notice = (cls, ico, text) => `<div class="notice ${cls}">${I(ico, 15)}<span class="grow">${text}</span></div>`;
const field = (label, control, hint = '') => `<div class="field"><label>${label}</label>${control}${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;

/* ==========================================================================
   Pages
   ========================================================================== */
const P = [];
const page = (o) => P.push(o);

/* ---------- Get started ---------- */
page({ id: '', group: 'Get started', title: 'Introduction', keywords: 'home overview about clyra',
  render: () => `
  <div class="dsx-hero-art">${logo()}<div class="dsx-hero-copy"><b>The system behind Clyra</b><span>Tokens, components and patterns for a data platform that has to feel calm while it handles millions of rows.</span></div></div>
  <div class="dsx-eyebrow">Clyra Design System · v1.2</div>
  <h1 class="dsx-title">Calm interfaces for serious data.</h1>
  <p class="dsx-lead">Clyra turns an organisation’s tables into prediction endpoints and lets people ask questions about them in plain language. This is the system it is built with: <b>one token set, real components and the patterns</b> that make a model’s output readable, explainable and safe to act on.</p>
  <div class="dsx-stats">
    <div><b>${TOKENS_COUNT()}</b><small>Design tokens</small></div>
    <div><b>${P.filter((p) => p.group === 'Components').length}</b><small>Components</small></div>
    <div><b>${P.filter((p) => p.group === 'Patterns').length}</b><small>Patterns</small></div>
    <div><b>0</b><small>Visual changes from the refactor</small></div>
  </div>
  ${section('Start here', `<div class="dsx-grid">
    ${[['Foundations', 'palette', 'foundations/colour', 'Colour, type, spacing, radius, elevation, motion and icons.', 'layers'], ['Components', 'grid', 'components/button', 'Every building block, live, with code and accessibility notes.', 'grid'], ['Patterns', 'spark', 'patterns/ask-clyra', 'How the pieces combine into Clyra’s key moments.', 'spark'], ['Templates', 'table', 'templates/overview', 'Full pages from the running prototype.', 'table']].map(([t, , href, d, ic]) => `<a class="dsx-tile" href="#/${href}"><span class="dsx-tile-ico">${I(ic, 18)}</span><b>${t}</b><small>${d}</small></a>`).join('')}
  </div>`)}
  ${section('Principles', `<div class="dsx-grid">
    ${[['Show what matters, then stop', 'Every screen answers one question first. Secondary data is one click away, never in the way.'], ['Make the model accountable', 'Every prediction comes with its held-out score, its drivers and its version. Nothing is shown without a source.'], ['Calm by default', 'Anthracite, grey scale and white, with soft elevation. Lines only where they carry meaning: control boundaries and focus. Colour is reserved for state.'], ['Words before charts', 'A chart always comes with the sentence that explains it. Plain UK English, sentence case, no jargon.']].map(([t, d]) => `<div class="dsx-tile"><b>${t}</b><small>${d}</small></div>`).join('')}
  </div>`)}
  ${section('How it was made', `<p class="dsx-p">The prototype grew through several visual directions, and its stylesheet carried every layer. For v1.0 the CSS was rebuilt around a single token file with a computed-style diff over about 100 screens and states, so the product did not move by a pixel. Most token values and every component example on this site come from the running app, not from a separate mock-up.</p>
  ${list(['<b>tokens.css</b>: colour, type scale, spacing, radius, elevation and motion, light and dark.', '<b>styles.css</b>: 525 overridden declarations and about 140 unused selectors removed, 131 KB to 104 KB.', '85% of spacing and 83% of font sizes now read from tokens; the rest are deliberate optical adjustments.', 'Every text colour passes WCAG 2.2 AA (4.5:1); control boundaries and focus rings pass 3:1.'])}`)}
  <p class="dsx-foot">Design and front end by Leonardo Bressan. All names and data in the examples are simulated for privacy.</p>` });

page({ id: 'get-started/using', group: 'Get started', title: 'Using the system', keywords: 'install setup css link tokens theme',
  render: () => `
  <h1 class="dsx-title">Using the system</h1>
  <p class="dsx-lead">Clyra is plain HTML, CSS and JavaScript. Two stylesheets give you every token and component; a data attribute switches the theme.</p>
  ${section('1. Add the stylesheets', example('Load order', 'Tokens first, then components.', `<div class="notice accent">${I('code', 15)}<span class="grow">tokens.css defines the values, styles.css uses them. Load both, in this order.</span></div>`, { code: `<link rel="stylesheet" href="tokens.css" />\n<link rel="stylesheet" href="styles.css" />\n\n<!-- Fonts used by the type scale -->\n<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet" />` }))}
  ${section('2. Pick a theme', example('Light and dark', 'Set the attribute on the root element. Everything follows.', `<div class="row" style="gap:12px">${B('Light', 'primary', { ico: 'sun' })}${B('Dark', '', { ico: 'moon' })}</div>`, { code: `<html data-theme="light">  <!-- or "dark" -->\n\n<script>\n  document.documentElement.dataset.theme = 'dark';\n</script>` }))}
  ${section('3. Use tokens, not values', `<p class="dsx-p">Reach for a token before a literal value. If a value you need is missing, add it to tokens.css rather than hard-coding it in a component.</p>` + example('In your own CSS', '', `<div class="card pad" style="max-width:420px">A card spaced with <code>--space-5</code>, rounded with <code>--r-xl</code>.</div>`, { code: `.my-panel {\n  padding: var(--space-5);\n  border-radius: var(--r-xl);\n  background: var(--surface);\n  box-shadow: var(--shadow);\n  color: var(--ink);\n  font-size: var(--text-body);\n}` }))}
  ${section('Files', table(['File', 'What it holds'], [['<code>tokens.css</code>', 'All design tokens. Light on <code>:root</code>, dark overrides on <code>[data-theme="dark"]</code>.'], ['<code>tokens.json</code>', 'The same tokens as JSON, for design tools and other code.'], ['<code>styles.css</code>', 'Components and layout. Reads only from tokens.'], ['<code>ui/clyra-ui.js</code>', 'Web components for button, pill, field and card. See <a href="#/get-started/developers">For developers</a>.'], ['<code>tools/</code>', 'Consolidation scripts and the computed-style diff used to verify the refactor.']]))}` });

const UI_URL = 'https://leonardobressan-99.github.io/clyra/';
const api = (rows) => table(['Attribute', 'Values', 'What it does'], rows.map(([a, v, d]) => [`<code>${a}</code>`, v, d]));
page({ id: 'get-started/developers', group: 'Get started', title: 'For developers', keywords: 'developer web components npm install package code clyra-button clyra-field clyra-pill clyra-card api react vue angular',
  render: () => `
  <h1 class="dsx-title">For developers</h1>
  <p class="dsx-lead">The system ships as a package: the tokens, the component styles and four web components. Web components are standard HTML elements, so they work in plain HTML, React, Vue, Angular or Svelte.</p>
  ${section('1. Install', example('From GitHub with npm', 'The package lives in the repository root, so npm installs it straight from GitHub.', `<div class="notice accent">${I('code', 15)}<span class="grow">One script and two stylesheets. Load the tokens before the styles.</span></div>`, { code: `npm install github:leonardobressan-99/clyra\n\n// In your entry file\nimport 'clyra-ui/tokens.css';\nimport 'clyra-ui/styles.css';\nimport 'clyra-ui';            // registers <clyra-button>, <clyra-pill>, <clyra-field>, <clyra-card>` })
    + example('Or with a script tag', 'No build step. Served from GitHub Pages.', `<div class="notice">${I('globe', 15)}<span class="grow">Good for prototypes and static pages.</span></div>`, { code: `<link rel="stylesheet" href="${UI_URL}tokens.css" />\n<link rel="stylesheet" href="${UI_URL}styles.css" />\n<script src="${UI_URL}ui/clyra-ui.js" defer></script>` }))}
  ${section('2. Use the components', example('Live', 'These are the real web components, rendered on this page.', `<div class="stack" style="gap:16px;max-width:520px">
      <div class="row" style="gap:10px;flex-wrap:wrap"><clyra-button variant="primary" icon="chat">Ask Clyra</clyra-button><clyra-button>Cancel</clyra-button><clyra-button size="sm" variant="danger">Revoke</clyra-button></div>
      <div class="row" style="gap:8px;flex-wrap:wrap"><clyra-pill tone="ok" dot>healthy</clyra-pill><clyra-pill tone="live" dot>running · 40%</clyra-pill><clyra-pill tone="warn">medium</clyra-pill><clyra-pill tone="err">failed</clyra-pill></div>
      <clyra-field label="Host" mono value="screening-records.northvale.internal" hint="Port 5432 · read-only user"></clyra-field>
      <clyra-card eyebrow="System status" heading="All systems normal"><clyra-pill slot="actions" tone="ok" dot>healthy</clyra-pill><p class="muted" style="margin:0">4 sources connected, last sync 2 minutes ago.</p><clyra-button slot="foot" size="sm" icon="arrow">View sources</clyra-button></clyra-card>
    </div>`, { code: `<clyra-button variant="primary" icon="chat">Ask Clyra</clyra-button>\n<clyra-button>Cancel</clyra-button>\n<clyra-button size="sm" variant="danger">Revoke</clyra-button>\n\n<clyra-pill tone="ok" dot>healthy</clyra-pill>\n<clyra-pill tone="live" dot>running · 40%</clyra-pill>\n\n<clyra-field label="Host" mono\n  value="screening-records.northvale.internal"\n  hint="Port 5432 · read-only user"></clyra-field>\n\n<clyra-card eyebrow="System status" heading="All systems normal">\n  <clyra-pill slot="actions" tone="ok" dot>healthy</clyra-pill>\n  <p>4 sources connected, last sync 2 minutes ago.</p>\n  <clyra-button slot="foot" size="sm" icon="arrow">View sources</clyra-button>\n</clyra-card>` })
    + example('In React', 'React 19 passes attributes and events to custom elements directly.', `<div class="notice">${I('code', 15)}<span class="grow">Read the value from the event target, or from the element's <code>value</code> property.</span></div>`, { code: `import 'clyra-ui';\n\nexport function Connection({ onSave }) {\n  const [host, setHost] = useState('');\n  return (\n    <clyra-card heading="New connection">\n      <clyra-field label="Host" mono onInput={(e) => setHost(e.target.value)} />\n      <clyra-button slot="foot" variant="primary" onClick={() => onSave(host)}>Save</clyra-button>\n    </clyra-card>\n  );\n}` }))}
  ${section('How they are built', list(['Each element renders the same markup the app uses, so <code>styles.css</code> styles it with no extra CSS. A test (<code>tools/ui-test.py</code>) compares every element’s computed style with the app’s markup in 21 cases, light and dark: all identical.', 'They render in the light DOM, without shadow DOM, so your own CSS, form libraries and testing tools reach the inner <code>&lt;button&gt;</code> and <code>&lt;input&gt;</code> as usual.', 'The host element is <code>display: contents</code>, so wrapping never changes layout.', 'Native events bubble from the inner element: listen for <code>click</code>, <code>input</code> and <code>change</code> on the component.', 'Accessibility comes built in: fields link their label and hint, disabled buttons are really disabled, icons are hidden from screen readers.']))}
  ${section('API', `<h3>&lt;clyra-button&gt;</h3>` + api([['variant', '<code>primary</code> · <code>accent</code> · <code>ghost</code> · <code>danger</code>', 'Visual weight. Leave it out for the secondary button.'], ['size', '<code>sm</code>', 'Compact, for tables and card headers.'], ['icon', 'An icon name', 'Adds the icon before the label. Names are on the Iconography page.'], ['href', 'A URL', 'Renders a link styled as a button.'], ['type', '<code>button</code> · <code>submit</code> · <code>reset</code>', 'Defaults to <code>button</code>.'], ['block', 'boolean', 'Full width.'], ['disabled', 'boolean', 'Also available as a property.'], ['label', 'Text', 'Accessible name, for icon-only buttons.']])
    + `<h3>&lt;clyra-pill&gt;</h3>` + api([['tone', '<code>ok</code> · <code>warn</code> · <code>err</code> · <code>live</code> · <code>info</code> · <code>ghost</code>', 'State colour. Always pair it with a word.'], ['dot', 'boolean', 'Adds a status dot. The live dot pulses.']])
    + `<h3>&lt;clyra-field&gt;</h3>` + api([['label', 'Text', 'Visible label, linked to the input.'], ['hint', 'Text', 'Help text under the input, read by screen readers.'], ['value · placeholder · name · type', 'As on <code>&lt;input&gt;</code>', '<code>value</code> is also a property; <code>input</code> returns the inner element.'], ['mono', 'boolean', 'Monospace, for hosts, keys and code.'], ['multiline', 'boolean', 'A text area instead of a single line.'], ['full', 'boolean', 'Spans both columns in a two-column form.'], ['disabled · required · readonly', 'boolean', 'As on <code>&lt;input&gt;</code>.']])
    + `<h3>&lt;clyra-card&gt;</h3>` + api([['eyebrow', 'Text', 'Small label above the heading.'], ['heading', 'Text', 'Card title.'], ['level', '<code>2</code> · <code>3</code>', 'Heading level. Defaults to 3.'], ['pad', 'boolean', 'One padded area, no header or footer.'], ['slot="actions"', 'On a child', 'Puts the child on the right of the header.'], ['slot="foot"', 'On a child', 'Puts the child in the footer.']]))}
  ${section('Files', table(['File', 'What it holds'], [['<code>ui/clyra-ui.js</code>', 'The four components and the icon set. 13 KB, no dependencies.'], ['<code>ui/src/components.js</code>', 'Component source. Rebuild with <code>node tools/build-ui.js</code>.'], ['<code>tokens.css</code> · <code>tokens.json</code>', 'Design tokens.'], ['<code>styles.css</code>', 'Styles for every component, including the ones that are not web components yet: use their markup from the Components pages.'], ['<code>tools/ui-test.py</code>', 'Proves each component renders exactly like the app.']]))}` });

/* ---------- Foundations ---------- */
const COLOUR_GROUPS = [
  ['Brand', 'Anthracite is the whole brand. It carries the primary action, the navigation and the one dark block per screen.', [['--brand-surface', 'Brand surface', 'Sidebar, KPI band, logo tile, send button'], ['--brand-2', 'Brand hover', 'Hover on primary buttons'], ['--sage', 'Sage', 'Secondary text on brand surfaces'], ['--accent', 'Accent', 'Focus ring, live dot, chart series 1'], ['--accent-pale', 'Accent pale', 'Selected rows, accent notices']]],
  ['Surfaces', 'Three steps of near-white. Depth comes from tone and shadow, not from boxes drawn around content.', [['--bg', 'Background', 'Page background'], ['--surface', 'Surface', 'Cards, modals, menus'], ['--surface-2', 'Surface 2', 'Table zebra, quiet panels'], ['--surface-3', 'Surface 3', 'Fields, secondary buttons, chips']]],
  ['Ink', 'Four text tones, all above 4.5:1 on every surface. Use the darkest that still reads as secondary.', [['--ink', 'Ink', 'Titles, body, values'], ['--ink-2', 'Ink 2', 'Long-form body text'], ['--muted', 'Muted', 'Labels, captions, metadata'], ['--faint', 'Faint', 'Placeholders, hints']]],
  ['Status', 'Muted, low-chroma tones that sit inside the palette. Only for state, always paired with a word or an icon.', [['--ok', 'Healthy', 'Serving, connected, passed'], ['--warn', 'Attention', 'Drift, expiring keys'], ['--err', 'Error', 'Failed runs, destructive actions'], ['--info', 'Info', 'Neutral system messages']]],
  ['Data visualisation', 'Three series, ordered by emphasis, each above 3:1 on the chart surface. Series 2 is dashed and series 3 dotted, so they differ by more than tone.', [['--accent', 'Series 1', 'The series the answer is about'], ['--cc-2', 'Series 2', 'Comparison'], ['--cc-3', 'Series 3', 'Context']]],
  ['Accessibility', 'Tokens that make controls and focus visible to everyone.', [['--control-border', 'Control border', 'Fields, radios, checkboxes, switches (3:1)'], ['--focus-ring', 'Focus ring', '2px outline on keyboard focus'], ['--divider', 'Divider', 'Under tabs, above modal and card footers'], ['--row-selected', 'Row selected', 'Selected table rows']]],
  ['Code and console', 'An anthracite terminal with grey-scale syntax.', [['--term', 'Terminal', 'Code blocks, run console'], ['--term-ink', 'Terminal ink', 'Code text'], ['--term-str', 'String', 'Strings in code'], ['--term-ok', 'Console ok', 'Successful log lines']]],
];
const TOKENS_COUNT = () => { const s = [...document.styleSheets].find((x) => (x.href || '').endsWith('tokens.css')); if (!s) return 80; const set = new Set(); for (const r of s.cssRules) if (r.style) for (const p of r.style) if (p.startsWith('--')) set.add(p); return set.size; };
function lum(c) { const m = c.match(/\d+(\.\d+)?/g); if (!m) return 1; const [r, g, b] = m.slice(0, 3).map((v) => { v = v / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }
function rgbOf(cssColor) { const d = document.createElement('i'); d.style.color = cssColor; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; }
// Composite a translucent colour over the surface it sits on before measuring contrast
const flat = (c, under) => { const m = c.match(/[\d.]+/g).map(Number); if (m.length < 4 || m[3] >= 1) return c; const u = (under || rgbOf('var(--surface)')).match(/[\d.]+/g).map(Number); const a = m[3]; return `rgb(${[0, 1, 2].map((i) => Math.round(m[i] * a + u[i] * (1 - a))).join(',')})`; };
const ratio = (a, b) => { const bg = flat(rgbOf(b)); const fg = flat(rgbOf(a), bg); const [x, y] = [lum(fg), lum(bg)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

page({ id: 'foundations/colour', group: 'Foundations', title: 'Colour', keywords: 'color palette brand green sage surface ink status contrast swatch',
  render: () => `
  <h1 class="dsx-title">Colour</h1>
  <p class="dsx-lead"><b>Anthracite</b> (#161e1e), a grey scale and white. Status colours are muted, low-chroma tones that sit inside the palette, and every text colour passes WCAG AA. Swatches read the live token, so they change with the theme; click one to copy it.</p>
  ${COLOUR_GROUPS.map(([g, intro, items]) => section(g, `<div class="dsx-swatches">${items.map(([t, n, u]) => `<button class="dsx-swatch" data-ds="copytok" data-t="${t}"><div class="chip" style="background:var(${t})"><span data-val="${t}"></span></div><div class="meta"><b>${n}</b><code>${t}</code><small>${u}</small></div></button>`).join('')}</div>`, intro)).join('')}
  ${section('Contrast', `<div id="dsx-contrast"></div>`, 'Text pairs checked live against WCAG 2.2 in the current theme. AA needs 4.5:1 for body text and 3:1 for large text and UI.')}`,
  after: () => {
    $$('[data-val]').forEach((el) => (el.textContent = tok(el.dataset.val)));
    const pairs = [['--ink', '--surface', 'Body text on surface'], ['--ink-2', '--surface', 'Long-form text'], ['--muted', '--surface', 'Labels and captions'], ['--muted', '--bg', 'Labels on background'], ['--faint', '--surface', 'Placeholders and hints'], ['--control-border', '--surface', 'Field boundary (needs 3:1)'], ['--focus-ring', '--bg', 'Focus ring (needs 3:1)'], ['#ffffff', '--brand-surface', 'White on brand surface'], ['--sage', '--brand-surface', 'Sage on brand surface'], ['--btn-primary-ink', '--btn-primary', 'Primary button label'], ['--ok', '--ok-pale', 'Healthy pill'], ['--warn', '--warn-pale', 'Attention pill'], ['--err', '--err-pale', 'Error pill']];
    const v = (t) => (t.startsWith('--') ? `var(${t})` : t);
    $('#dsx-contrast').innerHTML = table(['Pair', 'Sample', 'Ratio', 'Result'], pairs.map(([f, b, label]) => { const r = ratio(v(f), v(b)); const ui = /3:1/.test(label); const pass = ui ? (r >= 3 ? 'AA (UI)' : 'Fails') : r >= 4.5 ? 'AA' : r >= 3 ? 'AA large' : 'Fails'; return [label, `<span style="background:${v(b)};color:${v(f)};padding:4px 10px;border-radius:8px;font-weight:600">Aa · Northvale</span>`, r.toFixed(2) + ':1', `<span class="dsx-contrast"><i class="${pass === 'Fails' ? 'fail' : ''}">${pass}</i></span>`]; }));
  } });

page({ id: 'foundations/typography', group: 'Foundations', title: 'Typography', keywords: 'type font space grotesk inter scale heading size weight',
  render: () => {
    const T = C._type || {};
    const tokFor = { '46px': '--text-display', '34px': '--text-heading', '26px': '--text-metric', '20px': '--text-title', '17px': '--text-lead', '15px': '--text-title-sm', '14px': '--text-body-lg', '13px': '--text-body', '12.5px': '--text-small', '12px': '--text-label', '11.5px': '--text-caption', '10.5px': '--text-micro' };
    const rows = Object.entries(T).filter(([, v]) => v).map(([k, v]) => `<div class="dsx-type-row"><div class="spec"><b>${k}</b>${v.family} · ${v.size} · ${v.weight}<br>${tokFor[v.size] ? `<code>${tokFor[v.size]}</code>` : ''}</div><div class="sample" style="font-family:${v.family === 'Space Grotesk' ? 'var(--display)' : 'var(--sans)'};font-size:${v.size};font-weight:${v.weight};letter-spacing:${v.tracking};line-height:1.25">${esc(v.sample || k)}</div></div>`).join('');
    return `
    <h1 class="dsx-title">Typography</h1>
    <p class="dsx-lead">Two families. <b>Space Grotesk</b> for titles, set light at weight 500 with tight tracking, gives Clyra its voice. <b>Inter</b> for everything else, from body to the numbers in tables.</p>
    ${section('Families', `<div class="dsx-grid"><div class="dsx-tile"><small>Display · <code>--display</code></small><b style="font-family:var(--display);font-size:40px;font-weight:500;letter-spacing:-.035em;line-height:1">Aa Gg 012</b><small>Titles, page headings, section headings. Weight 500, tracking −3.5% at large sizes.</small></div><div class="dsx-tile"><small>Text · <code>--sans</code></small><b style="font-size:40px;font-weight:600;letter-spacing:-.03em;line-height:1">Aa Gg 012</b><small>Body, controls, labels, numbers. Weights 400, 500 and 600.</small></div><div class="dsx-tile"><small>Code · <code>--code</code></small><b style="font-family:var(--code);font-size:34px;font-weight:500;line-height:1">{ } 012</b><small>Code samples, console output and keyboard keys only.</small></div></div>`)}
    ${section('Scale in use', `<div class="dsx-example" style="padding:8px 0">${rows}</div>`, 'Measured from the running app, so this is what people actually see. Each size has a token.')}
    ${section('Type tokens', table(['Token', 'Size', 'Used for'], [['--text-display', '46px', 'Overview greeting'], ['--text-heading', '34px', 'Page titles'], ['--text-metric', '26px', 'KPI values'], ['--text-title', '20px', 'Card and section titles'], ['--text-lead', '17px', 'Intro paragraphs'], ['--text-title-sm', '15px', 'List item titles'], ['--text-body-lg', '14px', 'Base body size'], ['--text-body', '13px', 'Navigation, dense body'], ['--text-small', '12.5px', 'Controls, table cells, metadata'], ['--text-label', '12px', 'Labels, table headers'], ['--text-caption', '11.5px', 'Pills, captions'], ['--text-micro', '10.5px', 'Fine print, hints']].map(([t, s, u]) => [`<code>${t}</code>`, s, u])))}
    ${section('Rules', list(['Sentence case everywhere: “Pick up where you left off”, never Title Case or ALL CAPS.', 'Numbers use Inter at weight 600 with tight tracking so large figures stay compact.', 'Plain UK English, no em dashes in sentences; a comma, a colon or a full stop always works better.', 'One title per card. If a card needs two headings it is two cards.']))}`;
  } });

page({ id: 'foundations/spacing', group: 'Foundations', title: 'Spacing & layout', keywords: 'space grid padding margin gap layout scale 4px',
  render: () => {
    const S = [['0-5', 2], ['1', 4], ['1-5', 6], ['2', 8], ['2-5', 10], ['3', 12], ['3-5', 14], ['4', 16], ['4-5', 18], ['5', 20], ['5-5', 22], ['6', 24], ['7', 28], ['8', 32], ['10', 40], ['12', 48]];
    return `
    <h1 class="dsx-title">Spacing & layout</h1>
    <p class="dsx-lead">A <b>4px grid with 2px half steps</b>. A token’s name is its size divided by four, so <code>--space-4</code> is 16px and <code>--space-2-5</code> is 10px.</p>
    ${section('Scale', `<div class="dsx-example" style="padding:8px 0">${S.map(([k, px]) => `<div class="dsx-space-row"><code>--space-${k}</code><span>${px}px</span><i style="width:${px * 6}px"></i></div>`).join('')}</div>`)}
    ${section('Layout', table(['Element', 'Value'], [['Sidebar', '<code>--sidebar-w</code> 252px, 76px collapsed, floating 12px from the edges'], ['Content', 'Max 1180px, 28px gutter next to the sidebar'], ['Cards', 'Padding <code>--space-5</code> to <code>--space-6</code>, gap between cards <code>--space-4</code>'], ['Breakpoints', '1280px (wide), 1100px (sidebar becomes a rail), 760px (mobile)'], ['Short screens', 'Below 980px of height the sidebar tightens; below 720px secondary items hide']]))}
    ${section('Coverage', `<p class="dsx-p">85% of spacing declarations in styles.css read from these tokens. The rest are 1px optical adjustments (7, 9, 11, 13px), kept on purpose because changing them would move the layout.</p>`)}`;
  } });

page({ id: 'foundations/shape', group: 'Foundations', title: 'Radius & elevation', keywords: 'radius corner shadow elevation depth border',
  render: () => `
  <h1 class="dsx-title">Radius & elevation</h1>
  <p class="dsx-lead">Content is grouped by <b>tone and soft shadow</b>, not by boxes drawn around it, and corners get rounder as elements get larger. Lines are kept for what needs them: the boundary of a control and the focus ring.</p>
  ${section('Radius', `<div class="dsx-shapes">${[['--r-sm', '10px', 'Chips, inputs in tables'], ['--r', '12px', 'Menus, small cards'], ['--r-lg', '18px', 'Panels, examples'], ['--r-xl', '22px', 'Cards, modals'], ['999px', 'Full', 'Buttons, fields, pills']].map(([t, v, u]) => `<button class="dsx-shape" ${t.startsWith('--') ? `data-ds="copytok" data-t="${t}"` : 'data-ds="copyval" data-v="999px"'}><div class="prev"><i class="${t === '999px' ? 'pill' : ''}" style="border-radius:${t.startsWith('--') ? `var(${t})` : t}"></i></div><div class="meta"><b>${t.startsWith('--') ? 'Radius ' + v : 'Full'}</b><code>${t.startsWith('--') ? t : '999px'}</code><small>${u}</small></div></button>`).join('')}</div>`)}
  ${section('Elevation', `<div class="dsx-shapes">${[['--shadow-sm', 'Small', 'Resting controls, search'], ['--shadow', 'Medium', 'Cards, examples'], ['--shadow-lg', 'Large', 'Menus, modals, toasts']].map(([t, n, u]) => `<button class="dsx-shape" data-ds="copytok" data-t="${t}"><div class="prev"><i class="lift" style="box-shadow:var(${t})"></i></div><div class="meta"><b>${n}</b><code>${t}</code><small>${u}</small></div></button>`).join('')}</div>`)}
  ${dd(`<div class="card pad" style="width:260px">Card on background, separated by shadow</div>`, 'Separate surfaces with tone and elevation.', `<div style="width:260px;padding:18px;border:1px solid #c9cfcd;border-radius:6px;background:var(--surface)">Box drawn with a grey border</div>`, 'Box content with grey borders. Lines are for controls and focus only.')}` });

page({ id: 'foundations/motion', group: 'Foundations', title: 'Motion', keywords: 'animation ease transition duration reduced motion',
  render: () => `
  <h1 class="dsx-title">Motion</h1>
  <p class="dsx-lead">Motion confirms, it never performs. One curve, <code>--ease</code>, a fast settle with no bounce.</p>
  ${section('Curve', `<div class="dsx-example" style="padding:24px"><div class="dsx-ease"><div class="dsx-ease-track" id="dsx-ease"><span class="dsx-ease-dot"></span></div>${B('Play', 'primary sm', { ico: 'play' })}<code>cubic-bezier(.2, .8, .2, 1)</code></div></div>`)}
  ${section('Durations', table(['Duration', 'Use'], [['140–200ms', 'Hover, focus, toggles, tooltips'], ['250–320ms', 'Sidebar collapse, drawers, toasts'], ['600ms', 'Chart lines drawing in, page-level fades'], ['Loop', 'Only for live state: a running run, a syncing source']]))}
  ${section('Reduced motion', `<p class="dsx-p">When the system asks for reduced motion, every animation and transition drops to an instant change. Live state stays visible through the dot and its label.</p>`)}`,
  after: () => { const b = $('.dsx-example .btn.primary'); b && (b.onclick = () => $('#dsx-ease').classList.toggle('go')); } });

page({ id: 'foundations/icons', group: 'Foundations', title: 'Iconography', keywords: 'icon svg glyph stroke',
  render: () => `
  <h1 class="dsx-title">Iconography</h1>
  <p class="dsx-lead">${Object.keys(window.ICONS).length} line icons on a 24px grid with a 1.7 stroke and round caps. They inherit the text colour. Click one to copy its name.</p>
  ${section('Sizes', `<div class="dsx-example" style="padding:24px"><div class="row" style="gap:28px;align-items:center">${[14, 16, 20, 24].map((s) => `<span class="row" style="gap:8px;color:var(--ink)">${I('layers', s)}<small class="muted">${s}px</small></span>`).join('')}</div></div>`, '14px inside buttons and pills, 16px in navigation and lists, 20px in empty states.')}
  ${section('Set', `<div class="dsx-icons">${Object.keys(window.ICONS).map((n) => `<button data-ds="copyicon" data-n="${n}">${I(n, 20)}<span>${n}</span></button>`).join('')}</div>`)}
  ${section('Usage', example('In markup', '', `${B('Refresh', '', { ico: 'refresh' })}${B('New run', 'primary', { ico: 'plus' })}`, { code: `<!-- icon(name, size, stroke) returns an inline SVG -->\n<button class="btn">\${icon('refresh', 14)}Refresh</button>` }))}` });

page({ id: 'foundations/theming', group: 'Foundations', title: 'Theming', keywords: 'dark mode light theme data-theme',
  render: () => `
  <h1 class="dsx-title">Theming</h1>
  <p class="dsx-lead">Light is the default. Dark mode is a <b>deep green-black</b>, not a grey: <code>[data-theme="dark"]</code> overrides only the tokens that change, and every component follows.</p>
  ${section('Try it', example('Same components, both themes', 'Use the switch in the header, or this one.', `<div class="row" style="gap:12px;flex-wrap:wrap">${B('Switch theme', 'primary', { ico: 'moon' })}${pill('serving', 'ok', 'ok')}${pill('drift', 'warn')}<span class="tag accent">v3</span></div>`))}
  ${section('What changes', table(['Token', 'Light', 'Dark'], [['--bg', '#f2f3f1', '#0b1010'], ['--surface', '#ffffff', '#161e1e'], ['--ink', '#161e1e', '#eef2f1'], ['--accent', '#161e1e', '#d3e2dc'], ['--brand-surface', '#161e1e', '#1f2b2a'], ['--btn-primary', '#161e1e', '#eef2f1']].map(([a, b, c]) => [`<code>${a}</code>`, b, c])))}`,
  after: () => { const b = $('.dsx-stage .btn.primary'); b && (b.onclick = () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark')); } });

page({ id: 'foundations/content', group: 'Foundations', title: 'Voice & content', keywords: 'writing copy tone language uk english words',
  render: () => `
  <h1 class="dsx-title">Voice & content</h1>
  <p class="dsx-lead">Clyra talks like a careful analyst: specific, short and honest about uncertainty. The model predicts, people decide.</p>
  ${section('Rules', list(['UK English: organisation, programme, colour, catalogue. Dates as 02/10/2026, money in £.', 'Sentence case for every title, button and label.', 'Lead with the number that matters: “2,960 invitees at high risk of not attending”.', 'Say where a number comes from: endpoint, version and held-out score.', 'Scores are signals for outreach or review, never a clinical or legal decision. Say so where it matters.', 'No em dashes in sentences. Use a full stop, a comma or a colon.']))}
  ${dd(`${notice('accent', 'spark', 'Suggested action: send an SMS reminder and offer another slot to the 2,960 high-risk invitees. The score is a signal for outreach, not a clinical decision.')}`, 'Specific, sourced, and clear about what the score is for.', `${notice('', 'alert', 'AI detected HIGH RISK patients — take action now!!')}`, 'Vague, alarming, capitalised, and silent about uncertainty.')}` });

/* ---------- Components ---------- */
const comp = (o) => page({ ...o, group: 'Components', tabs: o.tabs || ['Examples', 'Usage', 'Accessibility'] });

comp({ id: 'components/button', title: 'Button', keywords: 'button cta action primary secondary ghost danger', tabs: ['Examples', 'Configurator', 'Usage', 'Accessibility'],
  lead: 'Buttons start an action. A screen has one primary action at most; everything else is secondary or ghost.',
  Examples: () => example('Variants', 'Primary, secondary, ghost and danger.', `${B('Create endpoint', 'primary')}${B('Refresh')}${B('Cancel', 'ghost')}${B('Delete run', 'danger')}`)
    + example('Sizes', 'Default 36px, small 30px.', `${B('Default', 'primary')}${B('Small', 'primary sm')}${B('Default')}${B('Small', 'sm')}`)
    + example('With icon and shortcut', '', `${B('New run', 'primary', { ico: 'plus' })}${B('Refresh', '', { ico: 'refresh' })}${B('Ask Clyra', '', { ico: 'chat', kbd: '⌘J' })}`)
    + example('States', 'Disabled buttons keep their place and drop to 42% opacity.', `${B('Create endpoint', 'primary', { disabled: true })}${B('Refresh', '', { disabled: true })}`)
    + example('Full width', 'Inside narrow panels and on mobile.', `<div style="width:320px">${B('Start run', 'primary block', { ico: 'play' })}</div>`),
  Configurator: () => `<div class="dsx-example dsx-config"><div class="dsx-stage" id="cfg-stage"></div><div class="dsx-controls">
      ${field('Variant', `<div class="seg" data-cfg="variant">${['primary', 'secondary', 'ghost', 'danger'].map((v, i) => `<button class="${i ? '' : 'on'}" data-v="${v}">${v}</button>`).join('')}</div>`)}
      ${field('Size', `<div class="seg" data-cfg="size"><button class="on" data-v="default">default</button><button data-v="sm">small</button></div>`)}
      ${field('Label', `<input class="input" data-cfg="label" value="Create endpoint" />`)}
      ${field('Icon', `<select class="select" data-cfg="ico"><option value="">None</option>${['plus', 'play', 'refresh', 'chat', 'upload', 'layers', 'trash'].map((n) => `<option>${n}</option>`).join('')}</select>`)}
      <label class="dsx-check"><button class="switch" data-cfg="disabled" aria-label="Disabled"></button>Disabled</label>
      <label class="dsx-check"><button class="switch" data-cfg="block" aria-label="Full width"></button>Full width</label>
    </div></div><div class="dsx-example" style="padding:0 0 16px"><div class="dsx-code" style="display:block;margin-top:16px"><pre class="dsx-pre" id="cfg-code"></pre></div></div>`,
  Usage: () => section('When to use', table(['Variant', 'Use for'], [['Primary', 'The one action the screen exists for: Start run, Create endpoint, Send.'], ['Secondary', 'Every other action: Refresh, Export, Compare.'], ['Ghost', 'Low-emphasis actions in toolbars and dialogs: Cancel, Show code.'], ['Danger', 'Destructive actions, always behind a confirmation.']]))
    + dd(`${B('Cancel', 'ghost')}${B('Create endpoint', 'primary')}`, 'One primary, on the right, with a ghost escape next to it.', `${B('Save', 'primary')}${B('Publish', 'primary')}${B('Share', 'primary')}`, 'Several primary buttons competing for the same attention.')
    + section('Classes', table(['Class', 'Effect'], [['<code>.btn</code>', 'Secondary button, 36px, pill-shaped'], ['<code>.primary</code>', 'Ink-green fill (<code>--btn-primary</code>)'], ['<code>.ghost</code>', 'No fill until hover'], ['<code>.danger</code>', 'Error-coloured label'], ['<code>.sm</code>', '30px height'], ['<code>.block</code>', 'Full width'], ['<code>.accent</code>', 'Alias of primary, kept for compatibility']])),
  Accessibility: () => list(['Use a real <code>&lt;button&gt;</code> for actions and <code>&lt;a&gt;</code> for navigation.', 'Labels are verbs that say what happens: “Create endpoint”, not “OK”.', 'Disabled buttons use the <code>disabled</code> attribute so assistive technology announces them.', 'Focus is shown with a 2px accent outline (<code>:focus-visible</code>), offset by 2px.', 'Primary label contrast is above 15:1 in both themes.']),
  bind: () => {
    const st = { variant: 'primary', size: 'default', label: 'Create endpoint', ico: '', disabled: false, block: false };
    const draw = () => {
      const cls = [st.variant === 'secondary' ? '' : st.variant, st.size === 'sm' ? 'sm' : '', st.block ? 'block' : ''].filter(Boolean).join(' ');
      const html = B(esc(st.label), cls, { ico: st.ico, disabled: st.disabled });
      $('#cfg-stage').innerHTML = st.block ? `<div style="width:320px">${html}</div>` : html;
      $('#cfg-code').innerHTML = hl(`<button class="btn${cls ? ' ' + cls : ''}"${st.disabled ? ' disabled' : ''}>${st.ico ? `\n  \${icon('${st.ico}', 14)}` : ''}\n  ${st.label}\n</button>`);
    };
    $$('[data-cfg]').forEach((el) => {
      const k = el.dataset.cfg;
      if (el.classList.contains('seg')) el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', el).forEach((x) => x.classList.toggle('on', x === b)); st[k] = b.dataset.v; draw(); };
      else if (el.classList.contains('switch')) el.onclick = (e) => { e.preventDefault(); el.classList.toggle('on'); st[k] = el.classList.contains('on'); draw(); };
      else el.oninput = el.onchange = () => { st[k] = el.value; draw(); };
    });
    draw();
  } });

comp({ id: 'components/icon-button', title: 'Icon button', keywords: 'icon button toolbar ghost',
  lead: 'A square button with only an icon, for familiar actions in tight spaces: notifications, theme, collapse.',
  Examples: () => example('Variants', 'Bordered, ghost, small, with a dot for unread items.', `<button class="icon-btn" aria-label="Notifications" style="width:36px;height:36px">${I('bell')}</button><button class="icon-btn ghost" aria-label="Theme" style="width:36px;height:36px">${I('moon')}</button><button class="icon-btn ghost sm" aria-label="Collapse sidebar" style="width:30px;height:30px">${I('panel')}</button><button class="icon-btn has-dot" aria-label="3 unread notifications" style="width:36px;height:36px">${I('bell')}</button>`),
  Usage: () => list(['Only for actions people recognise from the icon alone. Anything else gets a text label.', 'Give it a tooltip (<code>data-tip</code>) when the action is not obvious.', 'The unread dot is the accent colour with a surface ring, so it reads on any background.']),
  Accessibility: () => list(['Always set <code>aria-label</code>; the icon is decorative.', 'The hit area is at least 30×30px; 36×36px in the header.', 'Include the count in the label when there is a dot: “3 unread notifications”.']) });

comp({ id: 'components/pill', title: 'Pill & status dot', keywords: 'pill status badge dot live serving paused error state', tabs: ['Examples', 'Configurator', 'Usage', 'Accessibility'],
  lead: 'Pills show the state of a run, endpoint or source. The dot repeats the state for scanning; the word carries the meaning.',
  Examples: () => example('States', '', `${pill('serving', 'ok', 'ok')}${pill('running · 28%', 'live', 'live')}${pill('drift', 'warn', 'warn')}${pill('failed', 'err', 'err')}${pill('paused')}${pill('preview', 'info')}`)
    + example('Dots', 'On their own in lists and the status chip.', `<span class="row" style="gap:18px">${['ok', 'live', 'warn', 'err', 'idle'].map((d) => `<span class="row" style="gap:8px"><span class="dot ${d}"></span><small>${d}</small></span>`).join('')}</span>`)
    + example('Status chip', 'In the top bar, the model service at a glance.', `<span class="status-chip"><span class="dot ok"></span>clyra-2 · operational</span>`),
  Configurator: () => `<div class="dsx-example dsx-config"><div class="dsx-stage" id="cfg-stage"></div><div class="dsx-controls">
      ${field('State', `<div class="seg" data-cfg="cls">${['ok', 'live', 'warn', 'err', 'none'].map((v, i) => `<button class="${i ? '' : 'on'}" data-v="${v}">${v}</button>`).join('')}</div>`)}
      ${field('Label', `<input class="input" data-cfg="label" value="serving" />`)}
      <label class="dsx-check"><button class="switch on" data-cfg="dot" aria-label="Dot"></button>Show dot</label>
    </div></div><div class="dsx-example" style="padding:0 0 16px"><div class="dsx-code" style="display:block;margin-top:16px"><pre class="dsx-pre" id="cfg-code"></pre></div></div>`,
  Usage: () => table(['State', 'Means'], [['ok', 'Serving, connected, completed'], ['live', 'Running or syncing right now'], ['warn', 'Needs attention but still working: drift, expiring key'], ['err', 'Stopped or failed'], ['default', 'Paused, draft, neutral']]) + dd(pill('serving', 'ok', 'ok'), 'Lower-case word that names the state.', `<span class="pill ok"><span class="dot ok"></span></span>`, 'A coloured dot with no word.'),
  Accessibility: () => list(['State is always written; colour is a second signal, never the only one.', 'Live dots stop animating when reduced motion is on.', 'Pill text stays above 4.5:1 against its pale background in both themes.']),
  bind: () => {
    const st = { cls: 'ok', label: 'serving', dot: true };
    const draw = () => { const c = st.cls === 'none' ? '' : st.cls; const html = pill(esc(st.label), c, st.dot ? (c || 'idle') : ''); $('#cfg-stage').innerHTML = html; $('#cfg-code').innerHTML = hl(pretty(html)); };
    $$('[data-cfg]').forEach((el) => { const k = el.dataset.cfg; if (el.classList.contains('seg')) el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', el).forEach((x) => x.classList.toggle('on', x === b)); st[k] = b.dataset.v; draw(); }; else if (el.classList.contains('switch')) el.onclick = (e) => { e.preventDefault(); el.classList.toggle('on'); st[k] = el.classList.contains('on'); draw(); }; else el.oninput = () => { st[k] = el.value; draw(); }; });
    draw();
  } });

comp({ id: 'components/tag', title: 'Tag', keywords: 'tag chip label version badge',
  lead: 'Tags label things that are not states: a version, a task type, a scope.',
  Examples: () => example('Variants', '', `<span class="tag">classification</span><span class="tag">inference</span><span class="tag accent">v3</span><span class="tag accent">new</span>`),
  Usage: () => list(['Use a tag for metadata, a pill for state.', '<code>.accent</code> marks the one tag that matters most in a row, like the live version.']),
  Accessibility: () => list(['Tags are text, so they read naturally. Avoid putting actions inside them.']) });

comp({ id: 'components/segmented', title: 'Segmented control & tabs', keywords: 'segmented control tabs switch view toggle range',
  lead: 'Segmented controls switch between views of the same content. Tabs switch between sections of a panel.',
  Examples: () => example('Segmented control', 'Icon or text segments.', `<div class="seg"><button class="on" aria-label="List view">${I('list', 14)}</button><button aria-label="Grid view">${I('grid', 14)}</button></div><div class="seg"><button>6M</button><button class="on">12M</button></div>`)
    + example('Tabs', '', `<div class="tabs"><button class="on">Profile</button><button>Preview</button><button>Lineage</button></div>`),
  Usage: () => list(['Two to five options. More than five becomes a select.', 'The selected segment changes the view immediately; there is no Apply step.']),
  Accessibility: () => list(['Mark the selected option with <code>aria-pressed</code> or <code>aria-selected</code> in production.', 'Icon-only segments need an <code>aria-label</code>.']) });

comp({ id: 'components/text-field', title: 'Text field', keywords: 'input select textarea form field label hint', tabs: ['Examples', 'Configurator', 'Usage', 'Accessibility'],
  lead: 'Fields have a toned fill and a 1px boundary that passes 3:1, so people can find them. On focus the fill turns white and a 2px focus ring appears.',
  Examples: () => example('Input, select and text area', '', `<div class="form-grid" style="width:100%;max-width:640px;display:grid;grid-template-columns:1fr 1fr;gap:16px">${field('Connection name', '<input class="input" placeholder="Screening Records" />')}${field('Base model', '<select class="select"><option>clyra-2</option><option>clyra-2-mini</option><option>clyra-2.1-preview</option></select>')}${field('Host', '<input class="input mono" value="screening-records.northvale.internal" />', 'Port 5432 · read-only user')}${field('Notes', '<textarea class="textarea" rows="3" placeholder="What is this source for?"></textarea>')}</div>`, { stage: 'col' }),
  Configurator: () => `<div class="dsx-example dsx-config"><div class="dsx-stage" id="cfg-stage"></div><div class="dsx-controls">
      ${field('Type', `<div class="seg" data-cfg="type"><button class="on" data-v="input">input</button><button data-v="select">select</button><button data-v="textarea">area</button></div>`)}
      ${field('Label', `<input class="input" data-cfg="label" value="Endpoint name" />`)}
      ${field('Hint', `<input class="input" data-cfg="hint" value="Lower case, hyphens only" />`)}
      <label class="dsx-check"><button class="switch" data-cfg="mono" aria-label="Monospace"></button>Monospace value</label>
    </div></div><div class="dsx-example" style="padding:0 0 16px"><div class="dsx-code" style="display:block;margin-top:16px"><pre class="dsx-pre" id="cfg-code"></pre></div></div>`,
  Usage: () => list(['Every field has a visible label above it. Placeholders give an example, never the label.', 'Hints sit under the field in the micro size and explain format or consequence.', 'Use <code>.mono</code> for hosts, keys and code-like values.']),
  Accessibility: () => list(['Associate labels with their control (<code>for</code>/<code>id</code> or wrapping).', 'The focus ring is 2px of the accent colour, visible in both themes.', 'The boundary uses <code>--control-border</code>, above 3:1 against every surface (WCAG 1.4.11), so the field does not rely on its fill alone.']),
  bind: () => {
    const st = { type: 'input', label: 'Endpoint name', hint: 'Lower case, hyphens only', mono: false };
    const draw = () => {
      const m = st.mono ? ' mono' : '';
      const ctl = st.type === 'select' ? `<select class="select${m}"><option>non-attendance-risk</option></select>` : st.type === 'textarea' ? `<textarea class="textarea${m}" rows="3">non-attendance-risk</textarea>` : `<input class="input${m}" value="non-attendance-risk" />`;
      const html = field(esc(st.label), ctl, esc(st.hint));
      $('#cfg-stage').innerHTML = `<div style="width:320px">${html}</div>`; $('#cfg-code').innerHTML = hl(pretty(html));
    };
    $$('[data-cfg]').forEach((el) => { const k = el.dataset.cfg; if (el.classList.contains('seg')) el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', el).forEach((x) => x.classList.toggle('on', x === b)); st[k] = b.dataset.v; draw(); }; else if (el.classList.contains('switch')) el.onclick = (e) => { e.preventDefault(); el.classList.toggle('on'); st[k] = el.classList.contains('on'); draw(); }; else el.oninput = () => { st[k] = el.value; draw(); }; });
    draw();
  } });

comp({ id: 'components/selection', title: 'Switch, checkbox & radio', keywords: 'switch toggle checkbox radio selection choice',
  lead: 'Switches turn a setting on immediately. Checkboxes select items. Radios pick one option from a short list.',
  Examples: () => example('Switch', '', `<button class="switch on" aria-label="Autoscale" data-ds="toggle"></button><button class="switch" aria-label="Leakage guard" data-ds="toggle"></button>`)
    + example('Checkbox', 'Used to select rows and tables.', `<span class="chk on" data-ds="chk">${I('check', 11, 3)}</span><span class="chk" data-ds="chk"></span>`)
    + example('Radio', '', `<div class="radio-row" style="display:flex;gap:10px"><button class="radio on"><span class="rdot"></span>Time split <small>recommended</small></button><button class="radio"><span class="rdot"></span>Random</button><button class="radio"><span class="rdot"></span>Grouped</button></div>`),
  Usage: () => list(['A switch acts at once. If the change needs a Save button, use a checkbox instead.', 'Radios show all options at once; keep them to five or fewer.']),
  Accessibility: () => list(['Switches need <code>aria-label</code> or a visible label, and <code>aria-checked</code> in production.', 'Checkbox and radio states are shown by shape (tick, filled dot), not colour alone.']) });

comp({ id: 'components/notice', title: 'Notice', keywords: 'notice alert banner callout info warning message',
  lead: 'Notices explain something about the page that people need before they act: where data lives, what a score means.',
  Examples: () => example('Variants', '', notice('', 'info', 'Runs are evaluated on a held-out 20% split that the model never sees.') + notice('accent', 'spark', 'Suggested action: send an SMS reminder and offer another slot to the 2,960 high-risk invitees.') + notice('warn', 'alert', 'Personal data stays in the UK (eu-west-2, London) and is never used to train shared models.'), { stage: 'col' }),
  Usage: () => table(['Variant', 'Use for'], [['Default', 'Neutral context'], ['Accent', 'A recommendation from Clyra'], ['Warn', 'Privacy, data residency, something with consequences']]),
  Accessibility: () => list(['Notices are static text, not live regions. Use a toast for events.', 'The icon is decorative; the sentence carries the meaning.']) });

comp({ id: 'components/card', title: 'Card', keywords: 'card container panel surface head foot',
  lead: 'Cards group one idea. White surface, 22px radius, soft shadow, an optional eyebrow and title.',
  Examples: () => example('Card with head and foot', '', `<section class="card" style="width:420px"><div class="card-head"><div><div class="eyebrow">Today</div><h2>3 things to do</h2></div><span class="sub">ordered by urgency</span></div><div class="card-body" style="padding:0 22px 8px;color:var(--ink-2)">Card body content.</div><div class="card-foot"><span class="muted">Updated 2m ago</span><a class="link-btn">View all →</a></div></section>`)
    + example('Plain card', '', `<div class="card pad" style="width:320px">A card with <code>.pad</code> for simple content.</div>`),
  Usage: () => list(['One title per card. If it needs two, it is two cards.', 'Never nest a card inside a card; use <code>--surface-2</code> for an inner panel.', 'The page has at most one dark card: the KPI band on the overview.']),
  Accessibility: () => list(['Use a <code>&lt;section&gt;</code> with a heading so screen readers can jump between cards.']) });

comp({ id: 'components/kpi-band', title: 'KPI band', keywords: 'kpi metrics numbers band dark stats',
  lead: 'Four numbers that answer “is everything fine?”. The only dark block on the overview, so the eye lands there first.',
  Examples: () => example('Overview KPIs', 'Captured from the live overview.', cap('kpiBand'), { stage: 'col' }),
  Usage: () => list(['Exactly four values, each with a unit and a short label.', 'A bar under a value shows use against a limit (compute this week).', 'Do not add trends here; trends live in the endpoint list sparklines.']),
  Accessibility: () => list(['White on <code>--brand-surface</code> is above 15:1; sage labels are above 6:1.', 'Values and labels are text, so they are read in order.']) });

comp({ id: 'components/table', title: 'Table', keywords: 'table data list rows catalogue zebra',
  lead: 'Tables carry the catalogue of tables, runs and keys. Zebra rows replace grid lines.',
  Examples: () => example('Data catalogue', 'Captured from the Data page.', cap('dataTable'), { stage: 'bleed', style: 'padding:16px' }),
  Usage: () => list(['Left-align text, right-align numbers.', 'The first column names the row and opens its drawer.', 'Rows highlight on hover with <code>--accent-pale</code>; selection uses the checkbox.']),
  Accessibility: () => list(['Use real <code>&lt;table&gt;</code>, <code>&lt;th&gt;</code> and <code>scope</code>.', 'Row actions are buttons with labels, not icon-only.']) });

comp({ id: 'components/navigation', title: 'Sidebar navigation', keywords: 'sidebar navigation nav menu collapse rail floating',
  lead: 'A floating ink-green panel. It holds the workspace, the main sections grouped by Build, Deploy and Understand, Ask Clyra and the profile.',
  Examples: () => example('Expanded', 'Captured from the app.', `<div class="dsx-shell-demo">${cap('sidebar')}</div>`, { stage: 'tall' })
    + example('Collapsed rail', 'Toggle with the panel button or ⌘\\. Tooltips show labels.', `<div class="shell sb-collapsed dsx-shell-demo" style="--sidebar-w:76px">${cap('sidebar')}</div>`, { stage: 'tall', style: 'height:760px' }),
  Usage: () => list(['Five to seven top-level items, grouped by the job they do.', 'Running work appears under Workspace so it is always one click away.', 'Collapses to a rail below 1100px and becomes a drawer on mobile.', 'All items stay visible on short laptop screens: secondary items hide first.']),
  Accessibility: () => list(['The sidebar is an <code>&lt;aside&gt;</code> with <code>aria-label="Primary"</code>.', 'Collapsed items keep their names in <code>aria-label</code>.', 'Active item is shown by fill and weight, not only colour.']) });

comp({ id: 'components/top-bar', title: 'Top bar', keywords: 'topbar header breadcrumbs search command',
  lead: 'Breadcrumbs on the left; search, service status and notifications on the right. Glass, so content scrolls under it.',
  Examples: () => example('Top bar', 'Captured from the app.', cap('topbar'), { stage: 'col' }),
  Usage: () => list(['The breadcrumb always starts with the workspace.', 'Search opens the command palette (⌘K).']),
  Accessibility: () => list(['The bell has an <code>aria-label</code> with the unread count.']) });

comp({ id: 'components/popover', title: 'Menu & popover', keywords: 'popover menu dropdown notifications profile workspace',
  lead: 'Small floating panels for choices and lists that belong to one control.',
  Examples: () => example('Profile menu', '', cap('popProfile')) + example('Notifications', '', cap('popNotifs')) + example('Workspace', 'Region, compliance and deployment at a glance.', cap('popWs')),
  Usage: () => list(['Open on click, close on outside click or Escape.', 'Keep it to one level; no nested menus.']),
  Accessibility: () => list(['Move focus into the menu on open and back to the trigger on close.']) });

comp({ id: 'components/palette', title: 'Command palette', keywords: 'command palette search cmd k jump',
  lead: 'One shortcut to jump anywhere: pages, tables, endpoints, runs and actions.',
  Examples: () => example('Palette', 'Captured from the app. ⌘K opens it anywhere.', cap('palette'), { stage: 'col' }),
  Usage: () => list(['Results are grouped by type. Actions come first.', 'Arrow keys move, Enter opens, Escape closes.']),
  Accessibility: () => list(['Use <code>role="listbox"</code> on results and keep the input focused.']) });

comp({ id: 'components/modal', title: 'Modal', keywords: 'modal dialog overlay connect',
  lead: 'Modals hold a focused task with a clear end: connect a source, create an endpoint, confirm a deletion.',
  Examples: () => example('Connect data', 'Captured from the app.', `<div class="overlay" style="position:absolute;inset:0;display:grid;place-items:center">${cap('modalConnect')}</div>`, { stage: 'frame', style: 'height:620px' })
    + example('Docs & shortcuts', '', `<div class="overlay" style="position:absolute;inset:0;display:grid;place-items:center">${cap('modalHelp')}</div>`, { stage: 'frame', style: 'height:560px' }),
  Usage: () => list(['Title says the task; the primary button finishes it.', 'If the task has steps, show them as tabs in the modal, not as new modals.']),
  Accessibility: () => list(['Trap focus inside, return it to the trigger on close, close on Escape.', 'Use <code>role="dialog"</code> and <code>aria-modal="true"</code> with a labelled title.']) });

comp({ id: 'components/drawer', title: 'Drawer', keywords: 'drawer side panel detail sheet',
  lead: 'Drawers show the detail of a row without leaving the list: a table’s profile, an endpoint’s health.',
  Examples: () => example('Table profile', 'Captured from the app.', `<div class="overlay" style="position:absolute;inset:0">${cap('drawerDataset')}</div>`, { stage: 'frame', style: 'height:700px' })
    + example('Endpoint', '', `<div class="overlay" style="position:absolute;inset:0">${cap('drawerEndpoint')}</div>`, { stage: 'frame', style: 'height:700px' }),
  Usage: () => list(['Use a drawer when people need to compare the detail with the list behind it.']),
  Accessibility: () => list(['Same focus rules as a modal.']) });

comp({ id: 'components/toast', title: 'Toast', keywords: 'toast snackbar notification feedback',
  lead: 'Toasts confirm that something happened. They leave on their own after four seconds.',
  Examples: () => example('Kinds', 'Press a button to see the real toast.', `${B('Copied', '', { ico: 'check' })}${B('Run started', '', { ico: 'spark' })}${B('Run failed', '', { ico: 'alert' })}`),
  Usage: () => list(['One sentence, past tense: “Endpoint refreshed”.', 'At most three on screen; the oldest leaves first.', 'Never put the only way to do something in a toast.']),
  Accessibility: () => list(['The stack is a polite live region, so screen readers announce toasts without interrupting.']),
  bind: () => { const [a, b, c] = $$('.dsx-stage .btn'); a.onclick = () => toast('Copied to clipboard', 'non-attendance-risk', 'ok'); b.onclick = () => toast('Run started', 'Cervical non-attendance · 25–34'); c.onclick = () => toast('Run failed', 'Practice list export has merged header rows', 'err'); } });

comp({ id: 'components/tooltip', title: 'Tooltip', keywords: 'tooltip hint hover label',
  lead: 'Tooltips name an icon-only control. They appear on hover and focus, on the dark brand fill.',
  Examples: () => example('Rail tooltip', 'Hover the icons.', `<div class="shell sb-collapsed" style="--sidebar-w:76px;display:flex;gap:24px;align-items:center"><div class="sidebar" style="position:relative;height:auto;padding:12px;width:76px"><nav class="nav"><button class="nav-item active" data-tip="Overview" aria-label="Overview"><span class="ico">${I('grid')}</span></button><button class="nav-item" data-tip="Data" aria-label="Data"><span class="ico">${I('db')}</span></button><button class="nav-item" data-tip="Endpoints" aria-label="Endpoints"><span class="ico">${I('layers')}</span></button></nav></div></div>`, { style: 'min-height:220px' }),
  Usage: () => list(['Two or three words. If it needs a sentence, use a hint under the control.']),
  Accessibility: () => list(['The tooltip repeats the <code>aria-label</code>; it is not the only source of the name.']) });

comp({ id: 'components/progress', title: 'Progress', keywords: 'progress bar meter usage loading',
  lead: 'A thin track for progress and usage. No percentages inside the bar; the number sits next to it.',
  Examples: () => example('Bars', '', `<div style="width:360px;display:grid;gap:18px"><div class="progress"><i style="width:28%"></i></div><div class="progress ink"><i style="width:64%"></i></div><span class="strip-bar" style="display:block"><i style="width:45%"></i></span></div>`),
  Usage: () => list(['Progress for runs, strip bar for usage against a limit.']),
  Accessibility: () => list(['Expose the value with <code>role="progressbar"</code> and <code>aria-valuenow</code> in production.']) });

comp({ id: 'components/chart', title: 'Chart', keywords: 'chart graph line bar data visualisation series',
  lead: 'Charts appear inside answers, always under the sentence that explains them. Line for change over time, bars for comparison.',
  Examples: () => example('Line chart in an answer', 'Captured from Ask Clyra: predicted attendance by IMD band.', cap('chatChart'), { stage: 'bleed', style: 'padding:0' })
    + example('Bar chart', 'Flagged invitations by region.', cap('chatBar'), { stage: 'bleed', style: 'padding:0' }),
  Usage: () => list(['Series 1 is the subject of the sentence; series 2 and 3 are context.', 'One marker at most, for the event that explains the change.', 'Every chart names its source: endpoint, version and row count.']),
  Accessibility: () => list(['The explaining sentence is the text alternative; the chart is an illustration of it.', 'Series are distinguished by lightness and by legend labels, not hue alone.']) });

comp({ id: 'components/small', title: 'Logo, avatar & key', keywords: 'logo brand mark avatar initials kbd keyboard file icon',
  lead: 'Small pieces used everywhere: the brand mark, people, keyboard shortcuts and file types.',
  Examples: () => example('Brand mark', 'On light, on the brand tile, small.', `${logo()}<span class="dsx-logo-tile" style="width:44px;height:44px;border-radius:12px">${logo('inv')}</span>${logo('xs')}`)
    + example('Avatar', '', `<span class="avatar">HC</span><span class="ws-avatar">NS</span>`)
    + example('Keyboard keys', '', `<kbd>⌘K</kbd><kbd>⌘J</kbd><kbd>⌘\\</kbd><kbd>Esc</kbd>`)
    + example('File types', '', ['csv', 'json', 'parquet', 'xlsx', 'table', 'syn'].map((t) => `<span class="file-ico ${t}">${t === 'table' ? 'TBL' : t === 'syn' ? 'SYN' : t.toUpperCase()}</span>`).join('')),
  Usage: () => list(['The brand mark is never recoloured outside ink, white and the brand surface.', 'Avatars show initials; workspaces use a square avatar, people a round one.']),
  Accessibility: () => list(['The brand mark is <code>aria-hidden</code>; the product name is in text next to it.']) });

comp({ id: 'components/empty', title: 'Empty state', keywords: 'empty state zero no data blank',
  lead: 'Empty states say what goes here and offer the one action that fills it.',
  Examples: () => example('No endpoints yet', '', `<div class="empty" style="width:100%"><div class="ico">${I('layers', 20)}</div><h3>No endpoints yet</h3><p>Serve a finished run as an endpoint to get predictions over an API.</p><div class="row">${B('Go to workspace', 'primary sm')}</div></div>`, { stage: 'col' }),
  Usage: () => list(['Title says what is missing, text says why it matters, one button fixes it.']),
  Accessibility: () => list(['Use a heading so the state is announced as a section.']) });

/* ---------- Patterns ---------- */
const pat = (o) => page({ ...o, group: 'Patterns' });
pat({ id: 'patterns/ask-clyra', title: 'Ask Clyra', keywords: 'ask prompt chat greeting brief home',
  render: () => `<h1 class="dsx-title">Ask Clyra</h1><p class="dsx-lead">The overview opens with a sentence, not a dashboard: what happened, how well the models did, and the first thing to do. The prompt sits right under it.</p>
  ${example('Brief and prompt', 'Captured from the overview.', cap('brief') + cap('askHero'), { stage: 'col' })}
  ${section('How it works', list(['The brief is generated from live numbers: predictions served, average held-out score, open items.', 'The most urgent item is linked in the sentence itself.', 'Questions go to the right endpoint automatically; the language model writes the answer, the endpoint provides the numbers.']))}` });
pat({ id: 'patterns/attention', title: 'Things to do', keywords: 'attention list today urgent action priority',
  render: () => `<h1 class="dsx-title">Things to do</h1><p class="dsx-lead">At most three items, ordered by urgency, each with one action. The first one gets the dark number.</p>
  ${example('Today', 'Captured from the overview.', cap('today'), { stage: 'col' })}
  ${section('Ordering', table(['Rank', 'Kind'], [['1', 'Drift or failure on a serving endpoint'], ['2', 'A model finding that needs outreach (risk, anomaly, capacity)'], ['3', 'Running work'], ['4', 'Housekeeping: expiring keys, unused tables']]))}` });
const planRow = (k, v, asked) => `<dt>${k}</dt><dd>${v}<span class="tag">${asked ? 'you asked' : 'suggested'}</span></dd>`;
pat({ id: 'patterns/prepare-run', title: 'Prepare a run', keywords: 'ask clyra agent run plan fill wizard approve launch',
  render: () => `<h1 class="dsx-title">Prepare a run</h1><p class="dsx-lead">Ask Clyra turns a sentence into a run, fills in the wizard in view, and leaves the launch to the person.</p>
  ${example('Plan', 'The answer to “Set up a run on non-attendance risk with the fast model”.', `<div class="run-plan" style="width:100%;max-width:640px"><h4>Non-attendance risk</h4><dl>${planRow('Predicts', 'attended', true)}${planRow('Tables', 'screening.invitations, REGISTER.PATIENTS', false)}${planRow('Base model', 'clyra-2-mini · fast · 0.3B · lower cost', true)}${planRow('Split', 'time · scored on the most recent rows', false)}</dl><div class="row wrap"><button class="btn primary sm">${I('spark', 14)}Fill in the wizard</button><span class="hint">≈ 12.0 CU if you launch it</span></div></div>`, { stage: 'col' })}
  ${example('While it fills', 'The banner stays in view. The rest of the wizard cannot be changed until it ends or is stopped.', `<div class="notice accent wiz-ask" style="width:100%;margin:0">${I('spark', 15)}<span class="grow"><b>Ask Clyra is filling this in.</b> You can stop at any time.</span><button class="btn sm">Stop</button><button class="btn sm">Skip to review</button></div>`, { stage: 'col' })}
  ${section('Rules', list(['Say where each setting came from: <b>you asked</b> or <b>suggested</b>.', 'Never start a run, spend compute or change live data without a click from the person.', 'Say so when a request cannot be met exactly, and what was used instead.', 'Keep the draft the person had, and offer it back.', 'If the request is unclear, ask with examples instead of guessing.', 'With reduced motion, go straight to the review step.']))}` });

pat({ id: 'patterns/answer', title: 'Answer with chart', keywords: 'chat answer chart explanation llm endpoint',
  render: () => `<h1 class="dsx-title">Answer with chart</h1><p class="dsx-lead">Every answer has the same shape: a sentence with the finding, the chart, then what to do. The source is always named.</p>
  ${example('Conversation', 'Captured from Ask Clyra.', cap('chatChart'), { stage: 'bleed' })}
  ${section('Rules', list(['Numbers come from the endpoint, never from the language model.', 'Bold only the numbers the reader should remember.', 'End with the decision the reader can make, and what the score is not.']))}` });
pat({ id: 'patterns/run', title: 'Run progress', keywords: 'run progress console log stages training',
  render: () => `<h1 class="dsx-title">Run progress</h1><p class="dsx-lead">A run shows its stages and a readable log while it works: tables linked, values imputed, data problems found and fixed.</p>
  ${example('Run in progress', 'Captured from a live run.', cap('runLive'), { stage: 'bleed', style: 'padding:24px' })}
  ${section('Log language', list(['Write log lines as findings: “Found 1,184 duplicate invitations · kept the first”.', 'Warnings are things Clyra fixed or needs you to know, not errors.']))}` });
pat({ id: 'patterns/result', title: 'Run result', keywords: 'result metrics held out score accuracy auc drivers',
  render: () => `<h1 class="dsx-title">Run result</h1><p class="dsx-lead">The result leads with the held-out score against a baseline, then the drivers, then what you can do with it.</p>
  ${example('Finished run', 'Captured from a completed run.', cap('runResult'), { stage: 'bleed', style: 'padding:24px' })}` });
pat({ id: 'patterns/endpoints', title: 'Endpoint health', keywords: 'endpoint health drift serving api sparkline',
  render: () => `<h1 class="dsx-title">Endpoint health</h1><p class="dsx-lead">Each endpoint shows its state, version, score and 24 hours of traffic in one row. Drift is flagged where it happens.</p>
  ${example('Endpoints', 'Captured from the Endpoints page.', cap('endpointsList'), { stage: 'bleed', style: 'padding:24px' })}
  ${example('Status card', 'On the overview: sources, model and endpoints as one flow.', cap('statusCard'), { stage: 'col' })}` });
pat({ id: 'patterns/ledger', title: 'Trust ledger', keywords: 'report ledger audit version history',
  render: () => `<h1 class="dsx-title">Trust ledger</h1><p class="dsx-lead">Every change to a model is recorded with its held-out metrics, so anyone can see what changed and whether it got better.</p>
  ${example('Report', 'Captured from Reports.', cap('reportCard'))}` });
pat({ id: 'patterns/wizard', title: 'New run', keywords: 'wizard steps flow form workspace run',
  render: () => `<h1 class="dsx-title">New run</h1><p class="dsx-lead">A run is set up in four short steps. Defaults are safe: time-based split, leakage guard on, the base model that fits.</p>
  ${example('Wizard', 'Captured from Workspace › New run.', cap('wizard'), { stage: 'bleed', style: 'padding:24px' })}` });
pat({ id: 'patterns/privacy', title: 'Privacy & data residency', keywords: 'privacy gdpr residency region synthetic notice',
  render: () => `<h1 class="dsx-title">Privacy & data residency</h1><p class="dsx-lead">Where data lives is stated where people look at the data, and the workspace menu shows region, compliance and deployment.</p>
  ${example('Data notice', 'Captured from the Data page.', cap('dataNotice'), { stage: 'col' })}
  ${example('Workspace details', '', cap('popWs'))}` });

/* ---------- Templates ---------- */
const tpl = (id, title, route, lead) => page({ id: 'templates/' + id, group: 'Templates', title, keywords: 'template page layout ' + title,
  render: () => `<h1 class="dsx-title">${title}</h1><p class="dsx-lead">${lead}</p><div class="dsx-frame"><iframe src="../#/${route}" title="${title} template" loading="lazy" tabindex="-1"></iframe></div><div class="dsx-frame-bar">${I('info', 14)}The running prototype at 1440×900.<span class="spacer" style="flex:1"></span><a class="btn sm" href="../#/${route}" target="_blank" rel="noopener">Open full screen</a></div>`,
  after: fitFrames });
tpl('overview', 'Overview', 'overview', 'Brief, prompt and KPI band on the left; system status on the right; work to resume at the bottom.');
tpl('catalogue', 'Data catalogue', 'data', 'Sources, folders and tables, with profiles in a drawer.');
tpl('run', 'Run detail', 'workspace', 'Runs in a workspace, with progress, results and the path to an endpoint.');
tpl('chat', 'Ask Clyra', 'chat', 'Conversations on the left, the answer with its chart in the middle.');
tpl('endpoints', 'Endpoints', 'endpoints', 'Serving models, their health and traffic.');

/* ---------- Resources ---------- */
page({ id: 'resources/tokens', group: 'Resources', title: 'Tokens', keywords: 'tokens download json css variables',
  render: () => `<h1 class="dsx-title">Tokens</h1><p class="dsx-lead">Every value in one place. Download them for design tools or other code.</p>
  <div class="row" style="gap:10px;margin-bottom:32px"><a class="btn primary" href="../tokens.css" download>${I('code', 14)}tokens.css</a><a class="btn" href="../tokens.json" download>${I('code', 14)}tokens.json</a></div>
  <div id="dsx-tokens"></div>`,
  after: () => {
    const s = [...document.styleSheets].find((x) => (x.href || '').endsWith('tokens.css'));
    const light = {}, dark = {};
    if (s) for (const r of s.cssRules) { if (!r.style) continue; const t = r.selectorText === ':root' ? light : dark; for (const p of r.style) if (p.startsWith('--')) t[p] = r.style.getPropertyValue(p).trim(); }
    $('#dsx-tokens').innerHTML = table(['Token', 'Light', 'Dark', ''], Object.keys(light).map((k) => { const isColour = /^(#|rgb)/.test(light[k]); return [`<code>${k}</code>`, `<span class="row" style="gap:8px">${isColour ? `<i style="width:14px;height:14px;border-radius:4px;background:${light[k]};box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)"></i>` : ''}${esc(light[k])}</span>`, dark[k] ? `<span class="row" style="gap:8px">${/^(#|rgb)/.test(dark[k]) ? `<i style="width:14px;height:14px;border-radius:4px;background:${dark[k]}"></i>` : ''}${esc(dark[k])}</span>` : '<span class="muted">same</span>', `<button class="icon-btn ghost sm" data-ds="copytok" data-t="${k}" aria-label="Copy ${k}" style="width:28px;height:28px">${I('copy', 13)}</button>`]; }));
  } });
page({ id: 'resources/changelog', group: 'Resources', title: 'Changelog', keywords: 'changelog version history release',
  render: () => `<h1 class="dsx-title">Changelog</h1><p class="dsx-lead">What changed, and why.</p>
  ${section('v1.2 · December 2026', list(['Package: install from GitHub with npm, or load from GitHub Pages with a script tag.', 'Four web components, <code>&lt;clyra-button&gt;</code>, <code>&lt;clyra-pill&gt;</code>, <code>&lt;clyra-field&gt;</code> and <code>&lt;clyra-card&gt;</code>, that work in any framework.', 'Test that compares each component with the app markup, light and dark: 42 of 42 identical.', 'New page: For developers.']))}
  ${section('v1.1 · December 2026', list(['Ask Clyra prepares a run from a sentence: a plan that separates what was asked from what is suggested, then a wizard that fills in step by step. People can stop, skip or restore their draft, and only they can launch.', 'Wizard and quick run estimates now show the compute a launch really uses.', 'Selects show their chevron again. A later background rule had removed it, so they looked like text fields.']))}
  ${section('v1.0 · December 2026', list(['Single token file (<code>tokens.css</code>, <code>tokens.json</code>) for colour, type, spacing, radius, elevation and motion, light and dark.', 'Stylesheet consolidated: 525 overridden declarations and about 140 unused selectors removed, 131 KB to 104 KB.', 'Spacing and type scales added; 85% of spacing and 83% of font sizes now use them.', 'Verified with a computed-style diff across about 100 screens and states: zero visual changes.', 'This site: foundations, components with live examples and configurators, patterns and templates from the running app.', 'One deliberate visual fix found while documenting: small buttons now use the same pill shape as every other control (they had 6px corners).']))}
  ${section('Before v1.0', list(['Accessibility pass (November 2026): every text colour passes WCAG 2.2 AA, control boundaries and focus rings pass 3:1, muted status colours, dashed chart series, anthracite console and code.', 'Evergreen theme: anthracite #161e1e, no grey rules, dark KPI band and sidebar.', 'Floating glass sidebar with a collapsible rail.', 'Calm, Apple-inspired redesign: one sans family, pill controls, sentence case.']))}` });

/* ==========================================================================
   Router, nav, search, theme
   ========================================================================== */
const GROUPS = ['Get started', 'Foundations', 'Components', 'Patterns', 'Templates', 'Resources'];
function nav() {
  $('#dsx-nav').innerHTML = GROUPS.map((g) => `<h4>${g}</h4>` + P.filter((p) => p.group === g).map((p) => `<a href="#/${p.id}" data-id="${p.id}">${p.title}</a>`).join('')).join('');
}
function parse() { const h = location.hash.replace(/^#\/?/, ''); const p = P.find((x) => x.id && (h === x.id || h.startsWith(x.id + '/'))) || P.find((x) => x.id === h) || P[0]; const tab = p.tabs ? decodeURIComponent(h.slice(p.id.length + 1)) || p.tabs[0] : null; return { p, tab: p.tabs && p.tabs.includes(tab) ? tab : p.tabs && p.tabs[0] }; }
function render() {
  CODES.length = 0;
  const { p, tab } = parse();
  let html;
  if (p.render) html = p.render();
  else html = `<div class="dsx-eyebrow">${p.group}</div><h1 class="dsx-title">${p.title}</h1><p class="dsx-lead">${p.lead}</p>
    <div class="tabs dsx-tabs" role="tablist">${p.tabs.map((t) => `<button class="${t === tab ? 'on' : ''}" role="tab" aria-selected="${t === tab}" data-ds="tab" data-href="#/${p.id}/${encodeURIComponent(t)}">${t}</button>`).join('')}</div>
    <div class="dsx-tabpanel">${p[tab]()}</div>`;
  const i = P.indexOf(p), prev = P[i - 1], next = P[i + 1];
  html += `<div class="dsx-pager">${prev ? `<a href="#/${prev.id}"><small>Previous</small><b>${prev.title}</b></a>` : '<span style="flex:1"></span>'}${next ? `<a class="next" href="#/${next.id}"><small>Next</small><b>${next.title}</b></a>` : ''}</div>`;
  const main = $('#dsx-main');
  main.innerHTML = html;
  // examples are demos: stop their links and buttons from navigating
  $$('.dsx-stage a[href]', main).forEach((a) => a.removeAttribute('href'));
  $$('#dsx-nav a').forEach((a) => a.classList.toggle('on', a.dataset.id === p.id));
  document.title = (p.id ? p.title + ' · ' : '') + 'Clyra Design System';
  if (p.after) p.after();
  if (p.bind && (!p.tabs || tab === 'Configurator' || tab === p.tabs[0])) try { p.bind(); } catch (e) { /* bind only applies to its tab */ }
  document.body.classList.remove('dsx-nav-open');
}
function fitFrames() { $$('.dsx-frame').forEach((f) => { const s = f.clientWidth / 1440; const ifr = $('iframe', f); ifr.style.transform = `scale(${s})`; }); }
window.addEventListener('resize', fitFrames);

function setTheme(t) {
  root.dataset.theme = t;
  try { localStorage.setItem('clyra-ds-theme', t); } catch (e) { /* storage may be blocked */ }
  const b = $('[data-ds="theme"]'); b.innerHTML = I(t === 'dark' ? 'sun' : 'moon', 17); b.setAttribute('aria-label', `Switch to ${t === 'dark' ? 'light' : 'dark'} theme`);
  $('meta[name="theme-color"]').content = t === 'dark' ? '#0b1010' : '#f2f3f1';
  if (document.body.dataset.ready && parse().p.after) parse().p.after();
}

// search
const INDEX = () => P.map((p) => ({ p, text: (p.title + ' ' + p.group + ' ' + (p.keywords || '') + ' ' + (p.lead || '')).toLowerCase() }));
let hits = [], hi = 0;
function search(q) {
  const box = $('#dsx-results');
  q = q.trim().toLowerCase();
  if (!q) { box.hidden = true; return; }
  const terms = q.split(/\s+/);
  hits = INDEX().filter((x) => terms.every((t) => x.text.includes(t))).sort((a, b) => (b.p.title.toLowerCase().includes(q) - a.p.title.toLowerCase().includes(q))).slice(0, 8).map((x) => x.p);
  hi = 0;
  box.hidden = false;
  box.innerHTML = hits.length ? hits.map((p, i) => `<a href="#/${p.id}" class="${i ? '' : 'on'}" role="option">${I(p.group === 'Components' ? 'grid' : p.group === 'Foundations' ? 'layers' : p.group === 'Patterns' ? 'spark' : p.group === 'Templates' ? 'table' : 'book', 15)}${p.title}<small>${p.group}</small></a>`).join('') : `<div class="dsx-none">No results for “${esc(q)}”</div>`;
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-ds]');
  if (!t) { if (!e.target.closest('.dsx-search')) $('#dsx-results').hidden = true; if (e.target.closest('.dsx-stage a')) e.preventDefault(); return; }
  const k = t.dataset.ds;
  if (k === 'menu') document.body.classList.toggle('dsx-nav-open');
  else if (k === 'theme') setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  else if (k === 'code') { const ex = t.closest('.dsx-example'); ex.classList.toggle('show-code'); t.innerHTML = `${I('code', 14)}${ex.classList.contains('show-code') ? 'Hide code' : 'Show code'}`; }
  else if (k === 'copy') copy(CODES[+t.dataset.i], 'Code copied');
  else if (k === 'copytok') copy(`var(${t.dataset.t})`, 'Token copied');
  else if (k === 'copyval') copy(t.dataset.v, 'Value copied');
  else if (k === 'copyicon') copy(`icon('${t.dataset.n}', 16)`, 'Icon copied');
  else if (k === 'toggle') t.classList.toggle('on');
  else if (k === 'tab') { location.hash = t.dataset.href; }
  else if (k === 'chk') { t.classList.toggle('on'); t.innerHTML = t.classList.contains('on') ? I('check', 11, 3) : ''; }
});
$('#dsx-q').addEventListener('input', (e) => search(e.target.value));
$('#dsx-q').addEventListener('keydown', (e) => {
  const links = $$('#dsx-results a');
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % (links.length || 1); links.forEach((a, i) => a.classList.toggle('on', i === hi)); }
  else if (e.key === 'Enter' && hits[hi]) { location.hash = '#/' + hits[hi].id; e.target.value = ''; search(''); e.target.blur(); }
  else if (e.key === 'Escape') { e.target.value = ''; search(''); e.target.blur(); }
});
document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#dsx-q').focus(); } if (e.key === 'Escape') document.body.classList.remove('dsx-nav-open'); });
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

$('.dsx-search-ico').innerHTML = I('search', 15);
$('[data-ds="menu"]').innerHTML = I('menu', 18);
let saved = null; try { saved = localStorage.getItem('clyra-ds-theme'); } catch (e) { /* ignore */ }
nav();
setTheme(saved || 'light');
render();
document.body.dataset.ready = '1';
})();
