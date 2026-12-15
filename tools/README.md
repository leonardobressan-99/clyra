# Tools

Scripts used to turn the layered prototype stylesheet into a token-based one without changing a pixel.

| Script | What it does |
| --- | --- |
| `consolidate.js` | Moves every custom property into `tokens.css` (light + dark), drops declarations a later rule always overrides, folds same-selector rules when the cascade allows it, removes selectors whose classes the app never uses. |
| `tokenize.js` | Adds the spacing and type-scale tokens and swaps exact literal matches in `styles.css` for them. Writes `tokens.json`. |
| `cssdiff.py` | Opens two builds side by side with a frozen clock and compares the computed style of every element in ~100 states (pages, runs, chats, modals, menus, light/dark, collapsed sidebar, tablet, mobile, short screens). |
| `hook.py` | Exposes navigation and modal helpers on a test copy of `app.js`, so `cssdiff.py` can drive both builds the same way. |

```sh
npm i postcss@8 postcss-selector-parser@6
node tools/consolidate.js old/styles.css app.js index.html --out build
node tools/tokenize.js build
python3 tools/hook.py old/app.js && python3 tools/hook.py new/app.js
python3 tools/cssdiff.py old new   # must print "TOTAL states with differences: 0"
```
