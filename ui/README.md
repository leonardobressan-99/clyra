# Clyra UI

Tokens, component styles and web components of the Clyra design system.
Docs and live examples: https://leonardobressan-99.github.io/clyra/design-system/#/get-started/developers

## Install

```sh
npm install github:leonardobressan-99/clyra
```

```js
import 'clyra-ui/tokens.css';
import 'clyra-ui/styles.css';
import 'clyra-ui'; // registers <clyra-button>, <clyra-pill>, <clyra-field>, <clyra-card>
```

Or without a build step:

```html
<link rel="stylesheet" href="https://leonardobressan-99.github.io/clyra/tokens.css" />
<link rel="stylesheet" href="https://leonardobressan-99.github.io/clyra/styles.css" />
<script src="https://leonardobressan-99.github.io/clyra/ui/clyra-ui.js" defer></script>
```

## Use

```html
<clyra-button variant="primary" icon="chat">Ask Clyra</clyra-button>
<clyra-pill tone="ok" dot>healthy</clyra-pill>
<clyra-field label="Host" mono hint="Port 5432 · read-only user"></clyra-field>
<clyra-card eyebrow="System status" heading="All systems normal">
  <clyra-pill slot="actions" tone="ok" dot>healthy</clyra-pill>
  <p>4 sources connected.</p>
  <clyra-button slot="foot" size="sm">View sources</clyra-button>
</clyra-card>
```

The elements render the same markup as the Clyra app, in the light DOM, so `styles.css` styles them and
your CSS and tests reach the inner `<button>` and `<input>`. Native `click`, `input` and `change` events bubble
from the component. `<clyra-field>` has `value` and `input` properties.

## Develop

```sh
node tools/build-ui.js        # rebuild ui/clyra-ui.js from ui/src/components.js and the app's icons
python3 -m http.server 8765 &
python3 tools/ui-test.py      # must print "42 of 42 cases identical"
```

All names and data in the examples are simulated for privacy.
