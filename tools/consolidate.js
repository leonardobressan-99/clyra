// Consolidate Clyra's layered stylesheet without changing what renders.
// 1. Pull every token (custom property) out of :root / [data-theme="dark"] into one tokens.css,
//    keeping each token's effective value in light and in dark mode and dropping unused ones.
// 2. Drop declarations that a later rule with the same selector (same media context, or no
//    media context at all) always overrides.
// 3. Fold rules with the same selector list into their last occurrence when no rule in
//    between sets the same property family (so the cascade cannot change).
// 4. Drop selectors whose classes appear nowhere in the app's markup or scripts.
// Usage: node consolidate.js IN_CSS CORPUS_FILES... --out DIR [--report]
const fs = require('fs');
const postcss = require('postcss');
const sp = require('postcss-selector-parser');

const args = process.argv.slice(2);
const outDir = args[args.indexOf('--out') + 1];
const report = args.includes('--report');
const [inCss, ...rest] = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--out');
const corpus = rest.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const words = new Set(corpus.match(/[A-Za-z0-9_-]+/g));
// Class names built at runtime, like class="cc-line s${i}" or "sev-${x}": keep any class that
// starts with a prefix written right before a template placeholder inside a class attribute.
const DYNAMIC_PREFIXES = ['sev-', 'live-', 'console-', ...new Set((corpus.match(/class=(["'`])[^"'`]*\1/g) || []).flatMap((a) => (a.match(/([A-Za-z][\w-]*)\$\{/g) || []).map((m) => m.slice(0, -2))))];
const isDynamic = (name) => DYNAMIC_PREFIXES.some((p) => name.startsWith(p) && (p.endsWith('-') || /^\d+$/.test(name.slice(p.length))));

const root = postcss.parse(fs.readFileSync(inCss, 'utf8'));
const stats = { before: { rules: 0, decls: 0, important: 0 }, tokensMoved: 0, tokensDropped: [], dead: 0, merged: 0, unusedSelectors: [] };
root.walkRules((r) => { if (!inKeyframes(r)) stats.before.rules++; });
root.walkDecls((d) => { stats.before.decls++; if (d.important) stats.before.important++; });

function inKeyframes(node) { let p = node.parent; while (p) { if (p.type === 'atrule' && /keyframes$/.test(p.name)) return true; p = p.parent; } return false; }
function ctxOf(node) { const c = []; let p = node.parent; while (p && p.type !== 'root') { if (p.type === 'atrule') c.unshift('@' + p.name + ' ' + p.params.replace(/\s+/g, ' ').trim()); p = p.parent; } return c.join(' > '); }
const norm = (s) => s.replace(/\s+/g, ' ').replace(/\s*([>+~,])\s*/g, '$1').replace(/'/g, '"').trim();
const selList = (r) => r.selectors.map(norm);

/* ---------- 1. Tokens ---------- */
const TOKEN_SEL = { ':root': 'light', '[data-theme="dark"]': 'dark' };
const light = new Map(); const darkSeq = new Map(); // darkSeq: effective value when html is both :root and [data-theme=dark]
root.each((node) => {
  if (node.type !== 'rule') return;
  const kind = TOKEN_SEL[norm(node.selector)];
  if (!kind) return;
  node.each((d) => {
    if (d.type !== 'decl' || !(d.prop.startsWith('--') || d.prop === 'color-scheme')) return;
    const v = d.value.trim() + (d.important ? ' !important' : '');
    if (kind === 'light') light.set(d.prop, v);
    darkSeq.set(d.prop, v); // both selectors match in dark mode, so the later one in the file wins
    d.remove(); stats.tokensMoved++;
  });
  if (!node.nodes.length) node.remove();
});
// keep only tokens referenced somewhere (CSS, JS, HTML), following var() chains
const cssText = root.toString();
const refs = (s) => new Set((s.match(/var\(\s*(--[A-Za-z0-9_-]+)/g) || []).map((m) => m.replace(/var\(\s*/, '')));
const used = new Set([...refs(cssText), ...refs(corpus), ...(corpus.match(/['"`](--[a-z][a-z0-9-]*)/g) || []).map((m) => m.slice(1))]);
let grew = true;
while (grew) { grew = false; for (const [k, v] of [...light, ...darkSeq]) if (used.has(k)) for (const r of refs(v)) if (!used.has(r)) { used.add(r); grew = true; } }
const keep = (k) => k === 'color-scheme' || used.has(k);
for (const k of new Set([...light.keys(), ...darkSeq.keys()])) if (!keep(k)) stats.tokensDropped.push(k);

const GROUPS = [
  ['Surfaces', /^--(bg|bg-2|surface|surface-2|surface-3|glass|topbar-bg)$/],
  ['Ink', /^--(ink|ink-2|muted|faint)$/],
  ['Lines and tracks', /^--(line|line-2|track|grid-line)$/],
  ['Brand', /^--(brand|brand-2|brand-surface|sage|sage-2|accent|accent-ink|accent-pale|accent-line|btn-primary|btn-primary-ink)$/],
  ['Status', /^--(ok|ok-pale|warn|warn-pale|err|err-pale|info|info-pale)$/],
  ['Data visualisation', /^--cc-/],
  ['Accessibility', /^--(control-border|divider|focus-ring.*|row-selected)$/],
  ['Code and console', /^--(term.*|code)$/],
  ['Type', /^--(sans|display|mono)$/],
  ['Radius', /^--r(-|$)/],
  ['Elevation', /^--shadow/],
  ['Motion', /^--ease/],
  ['Layout', /^--(sidebar-w)$/],
];
function block(sel, map, comment) {
  const entries = [...map].filter(([k]) => keep(k));
  const placed = new Set();
  let out = `${comment ? `/* ${comment} */\n` : ''}${sel} {\n`;
  if (map.has('color-scheme')) { out += `  color-scheme: ${map.get('color-scheme')};\n`; placed.add('color-scheme'); }
  for (const [g, re] of GROUPS) {
    const items = entries.filter(([k]) => re.test(k) && !placed.has(k));
    if (!items.length) continue;
    out += `\n  /* ${g} */\n` + items.map(([k, v]) => (placed.add(k), `  ${k}: ${v};`)).join('\n') + '\n';
  }
  const other = entries.filter(([k]) => !placed.has(k));
  if (other.length) out += `\n  /* Other */\n` + other.map(([k, v]) => `  ${k}: ${v};`).join('\n') + '\n';
  return out + '}\n';
}
const darkOnly = new Map([...darkSeq].filter(([k, v]) => light.get(k) !== v));
const tokensCss = `/* ==========================================================================
   Clyra design tokens · the single source for colour, type, radius, elevation and motion.
   Light values live on :root; [data-theme="dark"] overrides only what changes.
   Generated from styles.css by consolidate.js. Edit here, not in styles.css.
   ========================================================================== */

${block(':root', light, 'Light (default)')}
${block('[data-theme="dark"]', darkOnly, 'Dark')}`;

/* ---------- 2. Dead declarations ---------- */
const rules = []; root.walkRules((r) => { if (!inKeyframes(r)) rules.push(r); });
const order = new Map(rules.map((r, i) => [r, i]));
const occ = new Map(); // key ctx|sel|prop -> [{decl, rule, idx, imp}]
for (const r of rules) {
  const ctx = ctxOf(r);
  for (const s of selList(r)) r.each((d) => {
    if (d.type !== 'decl') return;
    const k = `${ctx}|${s}|${d.prop}`;
    if (!occ.has(k)) occ.set(k, []);
    occ.get(k).push({ decl: d, rule: r, idx: order.get(r), imp: !!d.important });
  });
}
const winnerFor = (ctx, s, prop, d) => {
  // candidates: same context, plus later rules with no media context (they always apply)
  const own = occ.get(`${ctx}|${s}|${prop}`) || [];
  const glob = ctx ? (occ.get(`|${s}|${prop}`) || []).filter((o) => o.idx > order.get(d.parent)) : [];
  const all = [...own, ...glob].sort((a, b) => a.idx - b.idx || 0);
  const imp = all.filter((o) => o.imp);
  return (imp.length ? imp : all).slice(-1)[0];
};
for (const r of rules) {
  const ctx = ctxOf(r);
  r.each((d) => {
    if (d.type !== 'decl') return;
    const dead = selList(r).every((s) => { const w = winnerFor(ctx, s, d.prop, d); return w && w.rule !== r && (w.idx > order.get(r) || (w.imp && !d.important)); });
    if (dead) { d.remove(); stats.dead++; }
  });
}
root.walkRules((r) => { if (!r.nodes.length && !inKeyframes(r)) r.remove(); });

/* ---------- 3. Merge same-selector rules ---------- */
const FAMILY = (p) => {
  p = p.replace(/^-(webkit|moz|ms)-/, '');
  if (p.startsWith('--')) return p;
  if (/^(top|right|bottom|left|inset)/.test(p)) return 'inset';
  if (/^(gap|row-gap|column-gap)$/.test(p)) return 'gap';
  if (/^(align|justify|place)-/.test(p)) return 'align';
  if (p === 'line-height') return 'font';
  const fam = ['background', 'border', 'margin', 'padding', 'font', 'grid', 'flex', 'transition', 'animation', 'outline', 'text-decoration', 'overflow', 'list-style', 'columns', 'mask', 'inset'];
  return fam.find((f) => p === f || p.startsWith(f + '-')) || p;
};
const live = []; root.walkRules((r) => { if (!inKeyframes(r)) live.push(r); });
const groups = new Map();
live.forEach((r, i) => { const k = ctxOf(r) + '|' + selList(r).join(','); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); });
const famsOf = live.map((r) => { const s = new Set(); r.each((d) => d.type === 'decl' && s.add(FAMILY(d.prop))); return s; });
for (const idxs of groups.values()) {
  if (idxs.length < 2) continue;
  const target = live[idxs[idxs.length - 1]], ti = idxs[idxs.length - 1];
  for (const ri of idxs.slice(0, -1).reverse()) {
    const r = live[ri];
    const moved = [];
    r.each((d) => {
      if (d.type !== 'decl') return;
      const f = FAMILY(d.prop);
      let clash = false;
      for (let k = ri + 1; k < ti; k++) if (live[k] !== r && famsOf[k].has(f) && live[k].parent) { clash = true; break; }
      if (!clash && !target.some((t) => t.type === 'decl' && t.prop === d.prop)) moved.push(d);
    });
    if (moved.length) {
      moved.reverse().forEach((d) => { const c = d.clone(); d.remove(); target.prepend(c); stats.merged++; });
      famsOf[ti] = new Set([...famsOf[ti], ...moved.map((d) => FAMILY(d.prop))]);
    }
    if (!r.nodes.some((n) => n.type === 'decl')) r.remove();
  }
}

/* ---------- 4. Unused selectors ---------- */
const unusedSel = (s) => {
  let unused = false;
  sp((sel) => sel.walk((n) => {
    if (n.type === 'class' || n.type === 'id') {
      const name = n.value;
      if (!words.has(name) && !isDynamic(name)) unused = true;
    }
  })).processSync(s);
  return unused;
};
root.walkRules((r) => {
  if (inKeyframes(r)) return;
  const keepSel = r.selectors.filter((s) => { const u = unusedSel(s); if (u) stats.unusedSelectors.push(s.trim()); return !u; });
  if (!keepSel.length) r.remove(); else if (keepSel.length !== r.selectors.length) r.selectors = keepSel;
});
// unused keyframes
const animUsed = root.toString();
root.walkAtRules(/keyframes$/, (a) => { const n = a.params.trim(); const re = new RegExp(`animation(-name)?\\s*:[^;]*\\b${n}\\b`); if (!re.test(animUsed) && !corpus.includes(n)) { a.remove(); stats.unusedSelectors.push('@keyframes ' + n); } });
root.walkAtRules((a) => { if (a.nodes && !a.nodes.length) a.remove(); });
// tidy: drop comments that now head nothing (two comments in a row, or a trailing comment)
root.each((n) => { const nx = n.next(); if (n.type === 'comment' && (!nx || nx.type === 'comment') && !/^!|LAYER|THEME|REDESIGN/.test(n.text)) n.remove(); });

const after = { rules: 0, decls: 0, important: 0 };
root.walkRules((r) => { if (!inKeyframes(r)) after.rules++; });
root.walkDecls((d) => { after.decls++; if (d.important) after.important++; });
const header = `/* ==========================================================================
   Clyra · component and layout styles. Tokens live in tokens.css.
   ========================================================================== */\n`;
let out = root.toString().replace(/^\s*\/\*[\s\S]*?\*\/\s*/, '');
out = header + out.replace(/\n{3,}/g, '\n\n');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outDir + '/tokens.css', tokensCss);
fs.writeFileSync(outDir + '/styles.css', out);
if (report) console.log('dynamic class prefixes:', DYNAMIC_PREFIXES.join(' '));
console.log(JSON.stringify({ before: stats.before, after, tokensMoved: stats.tokensMoved, tokensKept: [...light.keys()].filter(keep).length, tokensDropped: stats.tokensDropped, dead: stats.dead, merged: stats.merged, unused: report ? stats.unusedSelectors : stats.unusedSelectors.length }, null, 1));
