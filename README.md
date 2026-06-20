# Shorts Block — Aggressive YouTube Shorts Blocker

A lightweight Chrome & Firefox extension (Manifest V3) that aggressively removes
YouTube Shorts everywhere they show up:

- **Home feed** — Shorts shelves and individual Shorts cards
- **Subscriptions feed**
- **Search results** — Shorts shelves and inline Shorts
- **Watch page** — Shorts in the recommendations sidebar
- **Left sidebar / mini-guide** — the "Shorts" nav entry
- **Channel pages** — the "Shorts" tab
- **Filter chips** — the "Shorts" chip in chip bars
- **Direct `/shorts/<id>` links** — optionally redirected to the normal player

It works flash-free (Shorts are hidden via CSS before the page paints) and keeps
up with YouTube's infinite scroll via a `MutationObserver`.

## Install (Chrome / Edge / Brave)

1. Go to `chrome://extensions`.
2. Turn on **Developer mode** (top-right).
3. Click **Load unpacked** and select this folder (`shorts-block`).
4. The red Shorts-Block icon appears in your toolbar. Click it to toggle options.

## Install (Firefox)

Temporary load (cleared on restart):

1. Go to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select the `manifest.json` file inside this folder.

For a permanent install you'd need to package and sign it via
[addons.mozilla.org](https://addons.mozilla.org/developers/) (or use Firefox
Developer/Nightly with `xpinstall.signatures.required` disabled).

## Options (toolbar popup)

- **Block Shorts** — master on/off switch. Toggles live, no page reload needed.
- **Redirect Shorts pages** — when on, opening a `/shorts/<id>` URL bounces you to
  the normal `/watch?v=<id>` player instead. Turn off to leave Shorts URLs alone
  (they'll just be hidden from feeds).

Settings sync across your browser profile via `chrome.storage.sync`.

## How it works

| File | Role |
|------|------|
| `manifest.json` | MV3 config; injects the content script + CSS on `*.youtube.com` at `document_start`. |
| `src/blocker.css` | Flash-free hiding. Rules are gated on `html.sb-active` so the toggle can switch them on/off without a reload. |
| `src/content.js` | Adds/removes `sb-active`, redirects Shorts URLs (SPA-aware), removes text-labelled "Shorts" chips/tabs, and runs a `MutationObserver` for lazy-loaded items. |
| `src/popup.*` | The toolbar settings UI. |
| `icons/` | Toolbar/action icons. |

## Notes

- Uses only the `storage` permission plus host access to `youtube.com` — no
  network requests, no tracking, no remote code.
- YouTube changes its DOM often. If a Short slips through, the CSS selectors in
  `src/blocker.css` are where to add a new rule (most are `:has()`-based and easy
  to extend).
