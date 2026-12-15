"""Capture real component markup from the running Clyra app for the design-system site.

Writes design-system/captured.js (window.CAPTURED = {...}). Run from the repo root:
  python3 tools/capture-components.py
The app is opened from a temporary hooked copy (tools/hook.py) with a frozen clock and a
seeded Math.random, so the output is stable between runs.
"""
import json, os, re, shutil, subprocess, tempfile
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tmp = tempfile.mkdtemp()
for f in ['index.html', 'tokens.css', 'styles.css', 'app.js', 'favicon.svg']:
    shutil.copy(os.path.join(ROOT, f), tmp)
subprocess.run(['python3', os.path.join(ROOT, 'tools', 'hook.py'), os.path.join(tmp, 'app.js')], check=True)

T0 = 1797000000000
SEED = "{ let s = 1234567; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }"
PREP = SEED + " localStorage.clear(); const T = window.__t; T.setS(T.demoState()); T.S().theme = 'light'; T.render();"

# name: (steps, selector, nth)
WANT = {
    'sidebar': ([], '.sidebar', 0),
    'topbar': ([], '.topbar', 0),
    'brief': ([], '.brief', 0),
    'askHero': ([], '.ask-hero', 0),
    'kpiBand': ([], '.home-kpis', 0),
    'today': ([], '.card.today', 0),
    'statusCard': ([], '.home2-side .card', 0),
    'resume': ([], '.resume', 0),
    'dataHead': (["go('data')"], '.page-head', 0),
    'dataNotice': (["go('data')"], '.notice', 0),
    'dataToolbar': (["go('data')"], '.toolbar', 0),
    'dataTable': (["go('data')"], '.tbl-wrap', 0),
    'endpointsList': (["go('endpoints')"], '.page', 0),
    'reportCard': (["go('reports')"], '.report-card', 0),
    'runResult': (["go('run/' + S.runs[9].id)"], '.page', 0),
    'runLive': (["go('run/' + S.runs[0].id)"], '.page', 0),
    'chatChart': (["go('chat/' + S.conversations[0].id)"], '.chat-main', 0),
    'chatBar': (["go('chat/' + S.conversations[3].id)"], '.chat-main', 0),
    'chatSide': (["go('chat/' + S.conversations[0].id)"], '.chat-side', 0),
    'wizard': (["go('workspace/new')"], '.page', 0),
    'apiPage': (["go('api')"], '.page', 0),
    'modalConnect': (["openConnect('upload')"], '.modal', 0),
    'modalHelp': (["showModal('help')"], '.modal', 0),
    'drawerDataset': (["showModal('dataset', { id: 'ds_inv', tab: 'profile' })"], '.drawer', 0),
    'drawerEndpoint': (["showModal('endpoint', { id: S.endpoints[0].id, tab: 'overview', input: playInput(S.endpoints[0]) })"], '.drawer', 0),
    'palette': (["showModal('palette', { q: '', idx: 0 })"], '.palette', 0),
    'popProfile': (["document.querySelector('.profile').click()"], '.popover', 0),
    'popNotifs': (["document.querySelector('[data-action=open-notifs]').click()"], '.popover', 0),
    'popWs': (["document.querySelector('.ws-switch').click()"], '.popover', 0),
}

TYPE = {
    'Display': '.brief h1', 'Page title': '.page-head h1', 'Section title': '.card-head h2', 'Lead': '.brief p',
    'Body': '.attn-main b', 'Control': '.btn', 'Small': '.attn-main small', 'Metric': '.home-kpis b',
    'Label': '.home-kpis small', 'Table header': '.tbl th', 'Table cell': '.tbl td', 'Navigation': '.nav-item',
}

def clean(html):
    html = re.sub(r'\sdata-(action|arg|to|input|change|run-bar|total-24h)="[^"]*"', '', html)
    return html

out = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1440, 'height': 900})
    pg.add_init_script(SEED)
    pg.clock.install(time=T0); pg.clock.pause_at(T0)
    pg.goto(f'file://{tmp}/index.html#/overview'); pg.wait_for_timeout(200)
    for name, (steps, sel, nth) in WANT.items():
        pg.evaluate("() => {" + PREP + "}")
        for s in steps:
            pg.evaluate("() => { const T = window.__t; const S = T.S(); const { go, showModal, openConnect, playInput } = T; " + s + "; }")
            pg.wait_for_timeout(80)
        pg.evaluate("() => document.getAnimations().forEach(a => { try { a.finish(); } catch (e) { a.pause(); } })")
        html = pg.evaluate(f"() => {{ const el = document.querySelectorAll({json.dumps(sel)})[{nth}]; return el ? el.outerHTML : null; }}")
        if not html:
            print('missing', name, sel)
            continue
        out[name] = clean(html)
    # type scale, measured from the live app
    pg.evaluate("() => {" + PREP + "}")
    types = {}
    for label, sel in TYPE.items():
        route = 'data' if 'Table' in label or label == 'Page title' else 'overview'
        pg.evaluate("() => { window.__t.go('" + route + "'); }"); pg.wait_for_timeout(60)
        types[label] = pg.evaluate(f"""() => {{ const el = document.querySelector({json.dumps(sel)}); if (!el) return null; const c = getComputedStyle(el);
            return {{ sel: {json.dumps(sel)}, family: c.fontFamily.split(',')[0].replace(/"/g, ''), size: c.fontSize, weight: c.fontWeight, lineHeight: c.lineHeight, tracking: c.letterSpacing, sample: el.textContent.trim().replace(/\\s+/g, ' ').slice(0, 60) }}; }}""")
    out['_type'] = types
    b.close()

dest = os.path.join(ROOT, 'design-system', 'captured.js')
os.makedirs(os.path.dirname(dest), exist_ok=True)
with open(dest, 'w') as f:
    f.write('/* Generated by tools/capture-components.py from the live app. Do not edit by hand. */\n')
    f.write('window.CAPTURED = ' + json.dumps(out, ensure_ascii=False, indent=0) + ';\n')
print('captured', len(out) - 1, 'components;', os.path.getsize(dest) // 1024, 'KB')

# icon set, copied verbatim from the app so the docs draw the same glyphs
core = open(os.path.join(ROOT, 'src', '01-core.js')).read()
start = core.index('const ICONS = {')
end = core.index('\n', core.index('const icon = ', start))
with open(os.path.join(ROOT, 'design-system', 'icons.js'), 'w') as f:
    f.write('/* Generated by tools/capture-components.py from src/01-core.js. */\n(() => {\n' + core[start:end] + '\nwindow.ICONS = ICONS; window.icon = icon;\n})();\n')
print('icons', core[start:end].count(": '"))

