#!/usr/bin/env python3
"""Checks that every Clyra UI web component renders exactly like the app's own markup.

For each case it renders the component and the hand-written app markup side by side,
then compares tag, classes, text and the computed style of every element, in light and dark.
Run with a static server on the repo root:  python3 -m http.server 8765 &  python3 tools/ui-test.py
"""
import json, sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/'
I = lambda n, s: f'__ICON_{n}_{s}__'
CASES = [
  ('button', '<clyra-button>Cancel</clyra-button>', '<button class="btn" type="button">Cancel</button>'),
  ('button primary icon', '<clyra-button variant="primary" icon="chat">Ask Clyra</clyra-button>', f'<button class="btn primary" type="button">{I("chat",14)}Ask Clyra</button>'),
  ('button sm icon', '<clyra-button size="sm" icon="layers">Create</clyra-button>', f'<button class="btn sm" type="button">{I("layers",13)}Create</button>'),
  ('button sm danger', '<clyra-button size="sm" variant="danger">Revoke</clyra-button>', '<button class="btn sm danger" type="button">Revoke</button>'),
  ('button ghost', '<clyra-button variant="ghost">Skip</clyra-button>', '<button class="btn ghost" type="button">Skip</button>'),
  ('button accent block', '<clyra-button variant="accent" block>Continue</clyra-button>', '<button class="btn accent block" type="button">Continue</button>'),
  ('button disabled', '<clyra-button variant="primary" disabled>Run</clyra-button>', '<button class="btn primary" type="button" disabled>Run</button>'),
  ('button link', '<clyra-button href="#/x">Docs</clyra-button>', '<a class="btn" href="#/x">Docs</a>'),
  ('pill', '<clyra-pill>v3</clyra-pill>', '<span class="pill">v3</span>'),
  ('pill ok dot', '<clyra-pill tone="ok" dot>healthy</clyra-pill>', '<span class="pill ok"><span class="dot ok"></span>healthy</span>'),
  ('pill live dot', '<clyra-pill tone="live" dot>running · 40%</clyra-pill>', '<span class="pill live"><span class="dot live"></span>running · 40%</span>'),
  ('pill warn', '<clyra-pill tone="warn">medium</clyra-pill>', '<span class="pill warn">medium</span>'),
  ('pill err', '<clyra-pill tone="err">failed</clyra-pill>', '<span class="pill err">failed</span>'),
  ('pill info', '<clyra-pill tone="info">create</clyra-pill>', '<span class="pill info">create</span>'),
  ('field', '<clyra-field label="Connection name" placeholder="My uploaded data"></clyra-field>', '<div class="field"><label>Connection name</label><input class="input" type="text" placeholder="My uploaded data"></div>'),
  ('field mono value', '<clyra-field label="Host" mono value="screening-records.northvale.internal"></clyra-field>', '<div class="field"><label>Host</label><input class="input mono" type="text" value="screening-records.northvale.internal"></div>'),
  ('field full hint', '<clyra-field label="Name" full hint="Shown to your team"></clyra-field>', '<div class="field full"><label>Name</label><input class="input" type="text"><div class="hint">Shown to your team</div></div>'),
  ('field multiline', '<clyra-field label="Notes" multiline placeholder="What is this source for?"></clyra-field>', '<div class="field"><label>Notes</label><textarea class="textarea" placeholder="What is this source for?"></textarea></div>'),
  ('card', '<clyra-card eyebrow="System status" heading="All systems normal" level="2"><clyra-pill slot="actions" tone="ok" dot>healthy</clyra-pill><p>Body</p></clyra-card>',
          '<div class="card"><div class="card-head"><div><div class="eyebrow">System status</div><h2>All systems normal</h2></div><span class="pill ok"><span class="dot ok"></span>healthy</span></div><div class="card-body"><p>Body</p></div></div>'),
  ('card foot', '<clyra-card heading="Held-out predictions"><p>Body</p><clyra-button slot="foot" size="sm">Report</clyra-button></clyra-card>',
          '<div class="card"><div class="card-head"><div><h3>Held-out predictions</h3></div></div><div class="card-body"><p>Body</p></div><div class="card-foot"><button class="btn sm" type="button">Report</button></div></div>'),
  ('card pad', '<clyra-card pad>A short note.</clyra-card>', '<div class="card pad">A short note.</div>'),
]
PAGE = '''<!doctype html><html data-theme="light"><head><meta charset="utf-8">
<link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="styles.css">
<style>.case{display:flex;gap:24px;padding:12px;width:900px}.case>div{width:420px;display:grid;align-items:start}</style></head>
<body><main id="m"></main><script src="ui/clyra-ui.js"></script></body></html>'''
PROPS = None
JS = r'''
([cases]) => {
  const ic = (s) => s.replace(/__ICON_(\w+)_(\d+)__/g, (_, n, z) => ClyraUI.icon(n, +z));
  const m = document.getElementById('m');
  m.innerHTML = cases.map(([n, c, r], i) => `<div class="case"><div id="c${i}">${c}</div><div id="r${i}">${ic(r)}</div></div>`).join('');
}'''
SNAP = r'''
(i) => {
  document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 0; });
  const out = [];
  const walk = (el, depth) => {
    for (const ch of el.children) {
      if (ch.localName.startsWith('clyra-')) { walk(ch, depth); continue; }
      if (ch.localName === 'style') continue;
      const cs = getComputedStyle(ch); const st = {};
      for (const p of cs) if (!p.startsWith('--')) st[p] = cs.getPropertyValue(p);
      const r = ch.getBoundingClientRect();
      out.push({ depth, tag: ch.localName, cls: ch.className && ch.className.baseVal === undefined ? ch.className : ch.getAttribute('class'),
        text: ch.children.length ? '' : ch.textContent, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, st });
      walk(ch, depth + 1);
    }
  };
  walk(document.getElementById(i), 0);
  return out;
}'''
fails = 0
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    pg.route('**/__ui_test.html', lambda r: r.fulfill(body=PAGE, content_type='text/html'))
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    for theme in ['light', 'dark']:
        pg.goto(BASE + '__ui_test.html'); pg.evaluate(f"document.documentElement.dataset.theme='{theme}'")
        pg.wait_for_function('window.ClyraUI'); pg.evaluate(JS, [[list(c) for c in CASES]])
        pg.evaluate("document.fonts.ready")
        for i, (name, _, _) in enumerate(CASES):
            a, r = pg.evaluate(SNAP, f'c{i}'), pg.evaluate(SNAP, f'r{i}')
            diffs = []
            if len(a) != len(r): diffs.append(f'{len(a)} elements vs {len(r)}')
            for x, y in zip(a, r):
                for k in ['depth', 'tag', 'cls', 'text', 'w', 'h']:
                    if x[k] != y[k]: diffs.append(f'{y["tag"]}.{k}: {x[k]!r} vs {y[k]!r}')
                for k in y['st']:
                    if x['st'].get(k) != y['st'][k]: diffs.append(f'{y["tag"]} {k}: {x["st"].get(k)} vs {y["st"][k]}')
            ok = not diffs
            fails += not ok
            print(f'{"ok  " if ok else "FAIL"} {theme:5} {name}' + ('' if ok else '\n      ' + '\n      '.join(diffs[:6])))
    b.close()
if errs: print('page errors:', errs); fails += 1
print(f'\n{len(CASES) * 2 - fails if not errs else "?"} of {len(CASES) * 2} cases identical')
sys.exit(1 if fails else 0)
