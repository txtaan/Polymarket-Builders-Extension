# Polymarket Builders Extension

A Chrome extension that surfaces Polymarket Builders Program stats directly on X (Twitter) profiles. When you visit a profile that matches a known builder, a Polymarket button appears — click it to see their rank, volume, and active users. You manually map X handles to builder project names via a settings page.

## Tech Stack

- **React** — UI for the popup card and options page
- **Tailwind CSS** — styling
- **Local Storage** (`chrome.storage.local`) — persists handle-to-builder mappings and cached leaderboard data

## Milestones

### M1 — Extension Scaffold & Content Script

Set up the project with a valid `manifest.json` (Manifest V3). Register a content script that runs on `x.com/*` and `twitter.com/*`.

**Test it**: Load the unpacked extension in `chrome://extensions`, navigate to any X profile, and confirm a console log like `[Polymarket] Content script loaded` appears in DevTools.

### M2 — Profile Detection & Button Injection

Read handle-to-builder mappings from `chrome.storage.local` (seeded with a hardcoded test mapping). On each X profile page, extract the `@handle` from the URL, check it against the mappings, and inject a small Polymarket button next to the profile name.

**Test it**: Hardcode a mapping (e.g. `@somehandle` → `"SomeBuilder"`). Visit that profile on X and confirm the button renders. Visit a non-mapped profile and confirm no button appears.

### M3 — Stats Card on Button Click

When the injected button is clicked, render a floating card showing placeholder builder stats: rank, volume, active users, and project name. Uses static mock data.

**Test it**: Click the Polymarket button on a matched profile. A styled card appears with mock stats. Click outside to dismiss it.

### M4 — Live Data from builders.polymarket.com

Fetch the leaderboard from `builders.polymarket.com` via the background service worker (to avoid CORS). Parse the embedded JSON to extract builder stats. Cache the result in `chrome.storage.local` with a 15-minute TTL. The stats card now shows real data.

**Test it**: Open the card on a mapped profile. Confirm it displays live rank, volume, and active users matching `builders.polymarket.com`. Disconnect from the network and confirm cached data still renders.

### M5 — Options Page for Handle Mappings

Build an options page where the user can add, edit, and delete X handle → builder project name mappings. Show a dropdown of known builder names (from the last fetched leaderboard) for easy selection.

**Test it**: Open the options page via right-click → "Options" on the extension icon. Add a new mapping. Navigate to that X profile and confirm the button appears with correct stats. Delete the mapping and confirm the button disappears on reload.
