# Clyra

Front-end prototype of **Clyra**, a data-language platform that turns an organisation's tables into prediction endpoints with a tabular foundation model. You connect sources, run a model on them, serve the result as a versioned endpoint and ask questions about it in plain language.

**Live prototype:** https://leonardobressan-99.github.io/clyra/

Design and front end by [Leonardo Bressan](https://www.leonardobressan.com).

> All names and data are simulated for privacy.

![Overview](docs/overview.png)

**Design system:** https://leonardobressan-99.github.io/clyra/design-system/

## Design system

Clyra's foundations, components, patterns and templates are documented in [`design-system/`](design-system/), built with the product's own stylesheets so every example is the real component:

- **Foundations**: colour (with live contrast checks), typography measured from the app, spacing, radius and elevation, motion, icons, theming, voice and content.
- **Components**: 23 components with live examples, configurators, usage guidance and accessibility notes.
- **Patterns and templates**: Ask Clyra, things to do, answers with charts, run progress, endpoint health, the trust ledger and full pages from the running prototype.
- **Tokens**: [`tokens.css`](tokens.css) and [`tokens.json`](tokens.json), the single source for colour, type, spacing, radius, elevation and motion in light and dark.

- **For developers**: the repo is an installable package with four web components, `<clyra-button>`, `<clyra-pill>`, `<clyra-field>` and `<clyra-card>`, that work in any framework. A test proves each one renders exactly like the app. See [`ui/`](ui/README.md).

```sh
npm install github:leonardobressan-99/clyra
```

The stylesheet was consolidated around these tokens and checked with a computed-style diff over about 100 screens and states (see [`tools/`](tools/)).

## What you can try

- **Overview**: what needs attention today, live endpoints and an "Ask Clyra" box.
- **Data**: connected sources and tables, with column profiles and previews.
- **Quick Run / Workspace**: run the model on one or more tables and watch each stage, from mapping tables without shared keys to the held-out evaluation.
- **Endpoints**: serve a run as an API, refresh it on new data, see drift.
- **Reports**: a ledger of every model change with its held-out metrics.
- **Ask Clyra**: chat with an endpoint, including interactive charts.

Everything runs in the browser. Actions are simulated and state is kept in `localStorage`; "Load demo workspace" in the profile menu restores the demo.

| Ask Clyra | Endpoints |
| --- | --- |
| ![Ask Clyra](docs/chat.png) | ![Endpoints](docs/endpoints.png) |

## Run locally

Open `index.html` in a browser. No build step or server is needed.

Styles are `tokens.css` (design tokens) and `styles.css` (components). The app is split into modules in `src/`. `app.js` is those files joined in order:

```sh
cat src/01-core.js src/02-data.js src/03-shell.js src/04-pages.js src/05-overlays.js src/06-actions.js > app.js
```
