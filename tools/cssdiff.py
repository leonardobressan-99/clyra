"""Compare computed styles of every element between two builds of the Clyra app.

Usage: python3 cssdiff.py BASE_DIR NEW_DIR
Both dirs hold index.html + css + app.js. The clock is frozen so runs, charts
and dates render the same in both. Exits 1 on any difference.
"""
import sys, json
from playwright.sync_api import sync_playwright

BASE, NEW = sys.argv[1], sys.argv[2]
T0 = 1797000000000  # fixed time for both pages

SNAP_JS = r"""() => {
  const out = [];
  const all = document.querySelectorAll('body *');
  const path = (el) => { const p = []; while (el && el !== document.body) { const i = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0; p.push(el.tagName + i); el = el.parentElement; } return p.reverse().join('/'); };
  for (const el of all) {
    const cs = getComputedStyle(el);
    let s = '';
    for (let i = 0; i < cs.length; i++) { const k = cs[i]; if (k.startsWith('--')) continue; s += k + ':' + cs.getPropertyValue(k) + ';'; }
    for (const ps of ['::before', '::after', '::placeholder']) {
      const c = getComputedStyle(el, ps);
      if (ps !== '::placeholder' && (c.content === 'none' || c.content === 'normal')) continue;
      s += '|' + ps + ':' + ['content','color','background-color','background-image','width','height','top','left','right','bottom','opacity','border-top-color','border-radius','transform','display','position','font-size'].map(k => k + '=' + c.getPropertyValue(k)).join(',');
    }
    out.push([path(el) + '.' + el.className.toString().slice(0, 60), s]);
  }
  return out;
}"""

def states():
    """Each state: (name, viewport, theme, collapsed, steps). steps run in-page."""
    routes = ['overview', 'data', 'quick-run', 'workspace', 'workspace/new', 'endpoints', 'api', 'reports', 'chat']
    S = []
    for r in routes:
        S.append((r, (1440, 900), 'light', False, [f"go('{r}')"]))
    for r in ['overview', 'data', 'endpoints', 'reports', 'chat', 'api', 'workspace']:
        S.append((r + '·dark', (1440, 900), 'dark', False, [f"go('{r}')"]))
    for r in ['overview', 'data']:
        S.append((r + '·collapsed', (1440, 900), 'light', True, [f"go('{r}')"]))
        S.append((r + '·collapsed·dark', (1440, 900), 'dark', True, [f"go('{r}')"]))
    for r in ['overview', 'data', 'endpoints']:
        S.append((r + '·short', (1512, 771), 'light', False, [f"go('{r}')"]))
        S.append((r + '·tablet', (1000, 800), 'light', False, [f"go('{r}')"]))
        S.append((r + '·mobile', (390, 844), 'light', False, [f"go('{r}')"]))
    S.append(('mobile·menu', (390, 844), 'light', False, ["go('overview')", "document.querySelector('[data-action=open-sidebar]')?.click()"]))
    S.append(('mobile·menu·dark', (390, 844), 'dark', False, ["go('overview')", "document.querySelector('[data-action=open-sidebar]')?.click()"]))
    # every run and some chats
    for i in range(10):
        S.append((f'run{i}', (1440, 900), 'light', False, [f"go('run/' + S.runs[{i}].id)"]))
    for i in range(4):
        S.append((f'chat{i}', (1440, 900), 'light', False, [f"go('chat/' + S.conversations[{i}].id)"]))
        S.append((f'chat{i}·dark', (1440, 900), 'dark', False, [f"go('chat/' + S.conversations[{i}].id)"]))
    # overlays
    ov = {
        'm·connect·upload': "openConnect('upload')", 'm·connect·db': "openConnect('db')", 'm·connect·cloud': "openConnect('cloud')", 'm·connect·api': "openConnect('api')",
        'm·generate': 'openGenerate()', 'm·llm': 'openLlm()', 'm·help': "showModal('help')", 'm·palette': "showModal('palette', { q: '', idx: 0 })",
        'm·folder': "showModal('folder', { name: '' })", 'm·key': "showModal('key', { name: '', scope: 'inference', exp: 'never' })",
        'm·dataset·profile': "showModal('dataset', { id: S.datasets.find(d => d.id === 'ds_inv').id, tab: 'profile' })",
        'm·dataset·preview': "showModal('dataset', { id: 'ds_inv', tab: 'preview' })",
        'm·endpoint': "showModal('endpoint', { id: S.endpoints[0].id, tab: 'overview', input: playInput(S.endpoints[0]) })",
        'm·endpoint·play': "showModal('endpoint', { id: S.endpoints[0].id, tab: 'playground', input: playInput(S.endpoints[0]) })",
        'm·report': "showModal('report', { id: S.reports[0].id })",
        'm·compare': "showModal('compare', { a: S.reports[0].id, b: S.reports[3].id })",
        'm·create-ep': "showModal('create-ep', { runId: S.runs[1].id, name: 'demo-endpoint', base: 'clyra-2', autoscale: true })",
        'm·confirm': "confirmDialog('Delete?', 'This cannot be undone.', 'Delete', () => {}, true)",
    }
    for k, js in ov.items():
        S.append((k, (1440, 900), 'light', False, ["go('overview')", js]))
    for k in ['m·connect·upload', 'm·dataset·profile', 'm·endpoint', 'm·palette', 'm·report']:
        S.append((k + '·dark', (1440, 900), 'dark', False, ["go('overview')", ov[k]]))
    for k, sel in [('pop·ws', '.ws-switch'), ('pop·profile', '.profile'), ('pop·notifs', '[data-action=open-notifs]')]:
        S.append((k, (1440, 900), 'light', False, ["go('overview')", f"document.querySelector('{sel}').click()"]))
        S.append((k + '·dark', (1440, 900), 'dark', False, ["go('overview')", f"document.querySelector('{sel}').click()"]))
    return S

def open_page(b, root, vp):
    pg = b.new_page(viewport={'width': vp[0], 'height': vp[1]})
    pg.add_init_script("(() => { let s = 1234567; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })()")
    pg.clock.install(time=T0)
    pg.clock.pause_at(T0)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'file://{root}/index.html#/overview')
    pg.wait_for_timeout(150)
    return pg, errs

def prep(pg, theme, collapsed, steps):
    pg.evaluate(f"""() => {{ localStorage.clear(); {{ let s = 1234567; Math.random = () => {{ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }}; }} const T = window.__t; T.setS(T.demoState()); const S = T.S(); S.theme = '{theme}'; S.ui.sbCollapsed = {str(collapsed).lower()}; T.render(); }}""")
    for s in steps:
        pg.evaluate(f"() => {{ const T = window.__t; const S = T.S(); const {{ go, showModal, openConnect, openGenerate, openLlm, confirmDialog, playInput }} = T; {s}; }}")
        pg.wait_for_timeout(60)
    pg.evaluate("() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); document.getAnimations().forEach(a => { try { a.finish(); } catch (e) { a.pause(); a.currentTime = 0; } }); }")
    pg.wait_for_timeout(80)

def main():
    bad = 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        pages = {}
        for name, vp, theme, coll, steps in states():
            if vp not in pages:
                pages[vp] = (open_page(b, BASE, vp), open_page(b, NEW, vp))
            (pa, ea), (pn, en) = pages[vp]
            prep(pa, theme, coll, steps); prep(pn, theme, coll, steps)
            A = pa.evaluate(SNAP_JS); N = pn.evaluate(SNAP_JS)
            if len(A) != len(N):
                print(f'✗ {name}: element count {len(A)} vs {len(N)}'); bad += 1; continue
            diffs = []
            for (ka, sa), (kn, sn) in zip(A, N):
                if sa != sn:
                    da = dict(x.split(':', 1) for x in sa.split('|')[0].split(';') if ':' in x)
                    dn = dict(x.split(':', 1) for x in sn.split('|')[0].split(';') if ':' in x)
                    props = [k for k in set(da) | set(dn) if da.get(k) != dn.get(k)]
                    pse = sa.split('|')[1:] != sn.split('|')[1:]
                    diffs.append((ka, [(k, da.get(k), dn.get(k)) for k in props][:6], pse))
            status = '✓' if not diffs else '✗'
            print(f'{status} {name}: {len(A)} elements' + (f', {len(diffs)} differ' if diffs else ''))
            for k, props, pse in diffs[:5]:
                print('    ', k[-90:], props, 'pseudo' if pse else '')
            bad += bool(diffs)
        for (pa, ea), (pn, en) in pages.values():
            if ea or en:
                print('page errors', ea[:2], en[:2]); bad += 1
        b.close()
    print('TOTAL states with differences:', bad)
    sys.exit(1 if bad else 0)

main()
