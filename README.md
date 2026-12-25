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
