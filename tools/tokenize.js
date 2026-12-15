// Add spacing and type-scale tokens, and use them in styles.css wherever a literal
// value matches a step exactly (so nothing moves). Off-scale values stay literal and are
// counted, so the docs can report how much of the CSS sits on the scale.
// Usage: node tokenize.js DIR   (DIR holds tokens.css + styles.css; both are rewritten)
const fs = require('fs');
const postcss = require('postcss');
const dir = process.argv[2];

const SPACE = { 2: '0-5', 4: '1', 6: '1-5', 8: '2', 10: '2-5', 12: '3', 14: '3-5', 16: '4', 18: '4-5', 20: '5', 22: '5-5', 24: '6', 28: '7', 32: '8', 40: '10', 48: '12' };
const TEXT = { '10.5px': 'micro', '11.5px': 'caption', '12px': 'label', '12.5px': 'small', '13px': 'body', '14px': 'body-lg', '15px': 'title-sm', '17px': 'lead', '20px': 'title', '26px': 'metric', '34px': 'heading', '46px': 'display' };
const stats = { space: { on: 0, off: 0 }, text: { on: 0, off: 0 } };

const root = postcss.parse(fs.readFileSync(dir + '/styles.css', 'utf8'));
root.walkDecls((d) => {
  if (/^(padding|margin)(-(top|right|bottom|left|inline|block)(-start|-end)?)?$|^(gap|row-gap|column-gap)$/.test(d.prop)) {
    d.value = d.value.replace(/(^|[\s(,])(-?)(\d*\.?\d+)px\b/g, (m, pre, neg, n) => {
      const key = SPACE[+n];
      if (!key || neg) { stats.space.off++; return m; }
      stats.space.on++;
      return `${pre}var(--space-${key})`;
    });
  }
  if (d.prop === 'font-size') {
    const v = d.value.trim();
    if (TEXT[v]) { d.value = `var(--text-${TEXT[v]})`; stats.text.on++; } else if (/px$/.test(v)) stats.text.off++;
  }
});
fs.writeFileSync(dir + '/styles.css', root.toString());

const spaceTokens = Object.entries(SPACE).map(([px, k]) => `  --space-${k}: ${px}px;`).join('\n');
const textTokens = Object.entries(TEXT).map(([px, k]) => `  --text-${k}: ${px};`).join('\n');
let tokens = fs.readFileSync(dir + '/tokens.css', 'utf8');
tokens = tokens.replace('  /* Radius */', `  /* Type scale */\n${textTokens}\n\n  /* Spacing · 4px grid with 2px half steps (name = px / 4) */\n${spaceTokens}\n\n  /* Radius */`);
fs.writeFileSync(dir + '/tokens.css', tokens);

// tokens.json: light and dark values, grouped, for design tools and other code
const parse = (sel) => {
  const m = tokens.match(new RegExp(sel.replace(/[[\]"]/g, '\\$&') + '\\s*\\{([\\s\\S]*?)\\n\\}'));
  const out = {}; let group = 'Other';
  for (const line of m[1].split('\n')) {
    const g = line.match(/\/\*\s*(.+?)\s*\*\//); if (g) { group = g[1].split(' · ')[0]; continue; }
    const d = line.match(/^\s*(--[\w-]+):\s*(.+);\s*$/); if (d) { (out[group] ||= {})[d[1]] = d[2]; }
  }
  return out;
};
fs.writeFileSync(dir + '/tokens.json', JSON.stringify({ name: 'Clyra design tokens', light: parse(':root'), dark: parse('[data-theme="dark"]') }, null, 2) + '\n');
console.log(JSON.stringify(stats));
