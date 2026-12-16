# Clyra

Front-end design prototype of Clyra, a data-language platform: connect tables, run a tabular foundation model on them, serve the result as a versioned prediction endpoint, and ask questions in plain language. Portfolio piece by Leonardo Bressan (product designer). Everything is simulated in the browser; there is no backend.

- Live app: https://leonardobressan-99.github.io/clyra/
- Design system: https://leonardobressan-99.github.io/clyra/design-system/
- Hosting: GitHub Pages from `main`, repository root. A push to `main` deploys in 1–2 minutes.

## Structure

| Path | What it is |
| --- | --- |
| `index.html` | App shell. Loads `tokens.css`, `styles.css`, `app.js`. |
| `src/01-core.js` … `src/06-actions.js` | App source: helpers and icons, seed data, shell (sidebar, routing), pages, modals and drawers, actions and simulation. |
| `app.js` | Build output: the six `src/` files joined in order. Never edit it by hand. |
| `tokens.css`, `tokens.json` | Design tokens, the single source for colour, type, spacing, radius, elevation and motion. Light on `:root`, dark overrides on `[data-theme="dark"]`. |
| `styles.css` | Components and layout. Reads values from tokens. |
| `design-system/` | Docs site. Uses the app's real `tokens.css` and `styles.css`. `captured.js` and `icons.js` are generated. |
| `ui/` | Web components package: `ui/src/components.js` (source), `ui/clyra-ui.js` (build, with the app's icons). `package.json` at the root makes the repo installable with `npm install github:leonardobressan-99/clyra`. |
| `tools/` | CSS consolidation, the computed-style diff, the component capture script. See `tools/README.md`. |
| `docs/` | README screenshots. |

## Commands

```sh
# Build after changing anything in src/
cat src/01-core.js src/02-data.js src/03-shell.js src/04-pages.js src/05-overlays.js src/06-actions.js > app.js && node --check app.js

# Run locally (any static server)
python3 -m http.server 8765   # then open http://127.0.0.1:8765/ and /design-system/

# Rebuild the web components after changing ui/src/ or the icons in src/01-core.js
node tools/build-ui.js
python3 tools/ui-test.py   # must end with "42 of 42 cases identical" (needs the local server)

# Refresh the design-system examples after changing app markup or icons
python3 tools/capture-components.py

# Prove a CSS refactor changes nothing visually (compares ~100 states)
python3 tools/hook.py old/app.js && python3 tools/hook.py new/app.js
python3 tools/cssdiff.py old new   # must end with "TOTAL states with differences: 0"
```

Python tools need `playwright` (Chromium); the CSS tools need `npm i postcss@8 postcss-selector-parser@6`.

## How the app works

- Vanilla JS single-page app, hash routing: `#/overview`, `data`, `quick-run`, `workspace`, `workspace/new`, `run/:id`, `endpoints`, `api`, `reports`, `chat`, `chat/:id`.
- All code runs inside one IIFE; global state is `S`, persisted in `localStorage` under `STORE_KEY` (`clyra-proto-v9`, `v: 9`). **Bump the key and `v` whenever seed data changes**, or browsers keep the old demo.
- Event delegation through `data-action`, `data-input` and `data-change` attributes, handled in `06-actions.js` (`ACTIONS`, `INPUTS`, `CHANGES`).
- Seed data uses a seeded RNG (mulberry32) and a column spec mini-language `name:kind(args)` in `SPECS` (`02-data.js`). `fixRow` keeps generated rows realistic (age and sex match the screening programme, attendance follows deprivation).
- Runs advance on a 350ms tick with stages and log lines; endpoints, reports and chat answers are derived from runs. Chat answers come from `answerFor` with interactive SVG charts (`CHARTS`).

## Demo content rules

- Demo customer: **Northvale Screening Partnership**, a fictional regional adult screening service in England (breast, cervical, bowel). User: Hannah Clarke, Head of Screening Analytics. Region `eu-west-2` (London), UK GDPR, dedicated deployment in the customer's tenancy. Ask Clyra uses Mistral.
- All names and data are synthetic. Never use NHS, real trusts, GP practices, real codes, logos or real people.
- UK English (organisation, programme, catalogue, colour), dates as dd/mm/yyyy, money in £.
- Keep numbers consistent across home, tables, charts and chat (for example 18,420 due and 2,960 high risk; 412 of 38,600 flagged; Yorkshire mobile units at 112% in week 3).
- Metrics must be believable: AUC 0.78–0.85, never above 0.9.

## Design rules

- Palette: anthracite `#161e1e` (`--brand-surface`), grey scale and white. Status colours are muted, low-chroma tones; colour other than brand is only for state, always paired with a word.
- Accessibility is a hard rule: every text colour passes WCAG 2.2 AA (4.5:1) on every surface; control boundaries (`--control-border`) and focus rings (`--focus-ring`) pass 3:1. Chart series differ by line style as well as tone.
- No boxes drawn around content: group with spacing, tone and soft shadows. Lines are only for control boundaries, focus and the thin `--divider` under tabs and above footers.
- Space Grotesk (weight 500) for titles only; Inter for everything else; `--code` monospace only for code, console and keys.
- Sentence case everywhere. **No em dashes in UI sentences.**
- Pill-shaped controls (buttons of every size, fields, pills); cards use `--r-xl`.
- One dark block per screen at most (sidebar aside): the KPI band on the overview.
- The sidebar keeps the privacy note "All names and data are simulated for privacy."

## Working rules

- Use tokens, never literal values. If a value is missing, add a token to `tokens.css` (and `tokens.json`).
- Edit `src/`, then rebuild `app.js`. Edit CSS in `styles.css` / `tokens.css` directly.
- `<clyra-*>` web components must render exactly the app's markup. When you change a component's markup in `src/`, update `ui/src/components.js` and the reference cases in `tools/ui-test.py` together.
- After a visual change to a component, rerun `tools/capture-components.py` so the design system shows it, and update the changelog in `design-system/ds.js`.
- Before pushing, open every route and the design system and check the console for errors.
- Commit messages: imperative subject, a short body saying why.
