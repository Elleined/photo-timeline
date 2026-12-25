# 2026 Field Archive — Interactive Photo Timeline

A simple, zero-dependency photo timeline built with plain HTML, CSS, and JavaScript. It runs **100% on Cloudflare R2 and a Cloudflare Worker** — no local image folders, no `events.json`, and no build step.

**Live site:** https://elleined.github.io/photo-timeline/

## Features
- **Horizontal timeline** — scroll with trackpad, mouse wheel, touch swipe, drag, or arrow keys.
- **Event cards** — alternating tiles above and below the center line with dates, titles, and hover-fanning photo stacks.
- **Scattered photo view** — click any event to open its photos with smooth animations and titles on hover or click.

## How It Works
1. Your browser opens the site (`index.html` + `app.js`).
2. `app.js` calls the **Cloudflare Worker** (`manifest.json`).
3. The Worker lists the folders inside your **Cloudflare R2** bucket and builds the timeline automatically from folder and file names.
4. Photos load directly from your public R2 URL.

## Add New Photos (No Code Needed)
1. Open the **`photo-timeline-media`** bucket in Cloudflare R2.
2. Upload photos into a folder named `YYYY-MM-DD-event-title/` (for example, `2027-01-10-japan-trip/kyoto_dawn.jpg`).
   - The folder prefix sets the **event date** (otherwise the earliest upload date is used).
   - The folder name becomes the **event title**, and each filename becomes the **photo title**.
3. Refresh the site *(updates appear within ~60 seconds)*.

## Run Locally
No build step or server required — just open `index.html` in your browser. It fetches live data directly from Cloudflare.

## Project Structure
- `index.html` — page layout and `window.TIMELINE_MANIFEST_URL` config
- `app.js` — timeline rendering, scrolling, scatter view, and manifest loading
- `styles.css` — layout, typography, colors, and animations
- `worker/manifest-worker.js` — read-only Cloudflare Worker that lists R2 folders
- `worker/wrangler.jsonc` — Worker configuration (`MEDIA_BUCKET` and `PUBLIC_BASE_URL`)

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
