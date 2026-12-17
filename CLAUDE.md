# reactive-streamdeck

Node.js library for using an Elgato USB Stream Deck **reactively**. Published on npm as
[`reactive-streamdeck`](https://www.npmjs.com/package/reactive-streamdeck), source on
GitHub at `askeron/reactive-streamdeck`. Usage example: https://github.com/askeron/reactive-streamdeck-example-app

## Core idea

The app only *declares* what pages and buttons look like; the library takes care of rendering.
A fixed interval (`setInterval(redraw, 200)` in `index.js`) re-evaluates every button of the
currently shown page and pushes changed icons to the device. Icons are compared via
`JSON.stringify` against the last drawn icon, so only real changes are rendered and sent.

Icon types (`icon.type`):
- `text` – text rendered via `@igxjs/text2png` (`text`, `textColor`, `backgroundColor`)
- `image` – image file (`relativePath`, resolved against `process.cwd()`), optional `labels`
  (text overlays with `position.{top,left,bottom,right}` as fractions 0..1, `color`, `backgroundColor`)
- `square` – solid color (`color.{r,g,b}`)
- `blank` – black
- `iconFunction` – `iconFunction()` is called on **every** redraw tick (every 200 ms) and must
  return one of the icon types above. This is what makes dynamic buttons possible.

Button callbacks: `onDown`, `onClick` (both on key down), `onUp`.

## Files

- `index.js` – opens the Stream Deck at `require` time (module-level singleton), redraw loop,
  key events, public API (`showPage`, `setBrightness`, `onError`, `registerExpressWebview`,
  `NUM_KEYS`, `getPagedStreamdeck()` with a named-page stack: `addPage`, `changePage`,
  `goBackToLastPage`, …). Works without a connected device (`streamDeck` is then `null`, 15 keys assumed).
- `icon-renderer.js` – renders icons with `sharp` to raw RGB buffers (device) and PNG (webview).
- `webview.js` – optional Express web UI mirroring the deck (`/` via WebSocket, `/legacy` via polling,
  `?app=android` for larger icons, `/click?keyIndex=`). The app passes its own Express app and `ws` server.
- Supported layouts: 6 keys (3x2), 15 keys (5x3), 32 keys (8x4).

## Build / test

- No build step, plain CommonJS. `npm test` runs `test/smoke-test.js`: loads the native modules,
  syntax-checks `index.js`/`webview.js` and renders every icon type. It deliberately does **not**
  require `index.js`, because that would open and clear a connected Stream Deck.
- Native dependencies: `sharp`, `canvas` (via text2png), `node-hid` (via `elgato-stream-deck`).
  Minimum Node is 20.9 (`engines`, dictated by `sharp`).
- CI: `.github/workflows/nodejs.yml` only checks that everything still installs and the smoke test passes
  (`npm ci` + `npm test`) on Ubuntu/Windows with the active Node LTS versions.
  macOS was removed on purpose (hosted macOS runners were often not available).

## Releasing to npm

- npm package owner: npm user `askeron`.
- Releases are published **locally by the user** (decision 2026-12-17; there is intentionally no publish workflow).
  The user runs `npm login` and `npm publish` themselves (2FA/OTP). Claude prepares everything else.
- Steps: `npm version X.Y.Z --no-git-tag-version`, `npm test`, commit, tag `vX.Y.Z`, push with tag,
  then the user runs `npm publish`.
- Versioning: still 0.x, so a breaking change (e.g. higher minimum Node) bumps the minor version.
- `npm pack --dry-run` shows what goes into the tarball (`.npmignore` excludes `node_modules`, `.github`, `test`, `CLAUDE.md`).

## Known quirks

- `elgato-stream-deck` is deprecated upstream (renamed to `@elgato-stream-deck/node`, promise-based API).
