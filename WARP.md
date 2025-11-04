# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

Project overview
- Minimal static blog scaffold: plain HTML, CSS, and a tiny JS file. No package manager, build system, linter, or test framework configured.

Common commands
- Preview locally (any OS with Python 3):
```sh path=null start=null
python -m http.server 5173
```
- Preview locally (Node present):
```sh path=null start=null
npx serve -l 5173 .
```
- Open the site directly from disk:
```powershell path=null start=null
start .\index.html
```

Build, lint, and tests
- Build: not applicable (no build step).
- Lint/format: not configured.
- Tests: not configured (no test suite).

Architecture and code structure
- index.html: Single entry point rendering the homepage and recent posts list; links to styles.css and script.js.
- styles.css: Global styles using CSS variables for theming; simple card/list layout; no pre/post-processing.
- script.js: Minimal behavior (sets dynamic footer year); placeholder for future routing/fetching if needed.
- No bundler, SPA framework, or server-side code—this is a purely static site. Edits to HTML/CSS/JS are reflected immediately in the browser.
