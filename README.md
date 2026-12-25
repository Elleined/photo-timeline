# 2026 Field Archive — Interactive Photo Timeline

A pure HTML, CSS, and JavaScript horizontal photo archive timeline.

## Features
- **Center horizontal timeline** scrollable by trackpad, mouse wheel, touch swipe, background drag, and arrow keys.
- **Alternating parent event tiles** above and below the center axis with formatted dates (`December 11, 2026 Friday`), titles, brief descriptions, and hover-fanning photo stacks.
- **Scattered photo view** with FLIP launch animation from the clicked stack, top-right event header (with collision exclusion zone), and animated metadata reveal on hover or single click.

## How This Was Built (Agentic Coding)
This project was designed and built collaboratively with an AI coding agent (**Antigravity**):
1. **Spec-first planning** — broke the idea into three focused feature specifications (horizontal timeline, alternating parent tiles, and scattered photo view) before writing any code.
2. **Design direction (`frontend-design` skill)** — installed Anthropic's `frontend-design` skill to guide intentional typography, palette, spacing, and motion while avoiding generic AI-slop UI defaults.
3. **Pure HTML/CSS/JS implementation** — generated a zero-dependency vanilla web app (no frameworks, bundlers, or runtime server required) paired with AI-generated editorial film photographs.
4. **Automated browser verification** — launched a headless browser agent to inspect layout, horizontal scrolling across desktop and narrow viewports, photo-to-date clearance, console errors, hover states, and scatter animations—fixing spacing, card clearance, and favicon issues before shipping.
5. **Iterative polish & deployment** — refined interactions from live feedback (removed the `Reshuffle` button, fixed immediate hover and single-click metadata pinning), created the GitHub repository, and published to GitHub Pages.

## Cloudflare R2 & Worker Architecture
Media is stored in **Cloudflare R2** and indexed dynamically by a read-only **Cloudflare Worker**, so you can add or update photo events without editing code or redeploying the site.

### How It Works
1. **Frontend (`index.html` + `app.js`)** — `index.html` sets `window.TIMELINE_MANIFEST_URL` to the deployed Worker endpoint. On load, `bootTimeline()` in `app.js` fetches the JSON manifest.
2. **Manifest Worker (`worker/manifest-worker.js`)** — Bound to `MEDIA_BUCKET` (`photo-timeline-media`) and `PUBLIC_BASE_URL`, the Worker lists all image objects in R2, groups them by top-level folder, merges optional metadata from `events.json`, and returns a CORS-enabled manifest JSON (cached for 60 seconds).
3. **Public Media Delivery (R2 `r2.dev`)** — Each photo `src` points directly to the R2 bucket's public URL (`https://pub-d37125b90bfa44a0bd686af130b91ef3.r2.dev/<folder>/<filename>`), with browser CORS configured for `GET`/`HEAD` requests.
4. **Offline / Local Fallback (`data.js`)** — If `window.TIMELINE_MANIFEST_URL` is unreachable or returns no events, `app.js` automatically falls back to `window.TIMELINE_EVENTS` in `data.js`.

### Live Resources
- **Live Site:** https://elleined.github.io/photo-timeline/
- **Manifest Worker:** `https://photo-timeline-manifest.r2-mcp.workers.dev/manifest.json`
- **R2 Bucket:** `photo-timeline-media` (`https://pub-d37125b90bfa44a0bd686af130b91ef3.r2.dev`)

### Adding New Events or Photos
1. Upload images into a new top-level folder in the `photo-timeline-media` R2 bucket (for example, `2027-01-10-japan-trip/photo1.jpg`).
2. *(Optional)* Update `events.json` in the root of the bucket to customize event `date`, `title`, `description`, photo order, captions, and `aspectRatio`. Folders without an entry in `events.json` are still picked up automatically using the folder name (and `YYYY-MM-DD-` prefix if present).
3. Refresh the site after the 60-second manifest cache expires.

### Worker Files
- `worker/manifest-worker.js` — Read-only Worker (`GET`, `HEAD`, `OPTIONS`) serving `/` and `/manifest.json`.
- `worker/wrangler.jsonc` — Wrangler configuration documenting `MEDIA_BUCKET`, `PUBLIC_BASE_URL`, `compatibility_date`, and observability settings.
- `worker/events.json` — Seed metadata exported from `data.js` and uploaded to the root of the R2 bucket.

