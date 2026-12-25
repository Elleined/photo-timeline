# 2026 Field Archive — Interactive Photo Timeline

A simple, zero-dependency photo timeline built with plain HTML, CSS, and JavaScript. Photos live in **Cloudflare R2** and are listed automatically by a **Cloudflare Worker**, so you can add new events without touching code.

**Live site:** https://elleined.github.io/photo-timeline/

## Features
- **Horizontal timeline** — scroll with trackpad, mouse wheel, touch swipe, drag, or arrow keys.
- **Event cards** — alternating tiles above and below the center line with dates, titles, short notes, and hover-fanning photo stacks.
- **Scattered photo view** — click any event to open its photos with smooth animations and captions on hover or click.

## How It Works
1. Your browser opens the site (`index.html` + `app.js`).
2. `app.js` asks a **Cloudflare Worker** for the list of events and photos (`manifest.json`).
3. The Worker reads the folders inside your **Cloudflare R2** bucket and sends back the photo URLs.
4. If the Worker can't be reached, the app automatically falls back to local sample data in `data.js`.

## Add New Photos (No Code Needed)
1. Open the **`photo-timeline-media`** bucket in Cloudflare R2.
2. Upload photos into a new folder, like `2027-01-10-japan-trip/photo1.jpg`.
3. Refresh the site *(new photos appear within ~60 seconds)*.

> **Tip:** To customize event titles, descriptions, photo order, or captions, edit `events.json` in the root of the bucket.

## Run Locally
No build step or server required — just open `index.html` in your browser.

## Project Structure
- `index.html` — page layout and `window.TIMELINE_MANIFEST_URL` config
- `app.js` — timeline rendering, scrolling, scatter view, and manifest loading
- `styles.css` — layout, typography, colors, and animations
- `data.js` — local fallback events and photo metadata
- `assets/` — local sample images
- `worker/` — Cloudflare Worker source (`manifest-worker.js`), config (`wrangler.jsonc`), and seed metadata (`events.json`)

## Live Endpoints
- **Manifest API:** `https://photo-timeline-manifest.r2-mcp.workers.dev/manifest.json`
- **Public R2 Bucket:** `https://pub-d37125b90bfa44a0bd686af130b91ef3.r2.dev`

## How This Was Built (Agentic Coding)
This project was designed and built collaboratively with **Antigravity**:
1. **Spec-first planning** — broke the idea into three feature specs before writing code (`specs/`).
2. **Design direction** — used the `frontend-design` skill for intentional typography, palette, spacing, and motion.
3. **Zero-dependency app** — pure HTML/CSS/JS with no frameworks or bundlers.
4. **Browser verification** — tested scrolling, layout clearance, hover states, and animations in a headless browser before shipping.
5. **Cloudflare & Pages setup** — deployed the R2 bucket + read-only manifest Worker and published the frontend to GitHub Pages.
