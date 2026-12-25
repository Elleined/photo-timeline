# Feature Spec 03: Scattered Photo View & Hover Metadata

## Overview
Clicking any parent event tile opens an immersive full-screen view where the parent's **title and description anchor to the top-right**, and its stacked photos **animate outward to scatter randomly across the screen**. Hovering any scattered photo brings it forward and reveals its **title and description metadata** with a polished animation.

## Goals
- Create a memorable, joyful transition from the tightly stacked timeline deck to a freeform scattered gallery.
- Keep event context (title, description, date, close action) effortlessly readable in the top-right corner without blocking the scattered photos.
- Make inspecting each scattered photo rewarding through smooth hover elevation and animated metadata reveal.

## Functional Requirements
1. **View Transition & Backdrop**
   - Clicking a parent tile triggers an overlay/stage covering the viewport (`100vw × 100vh`).
   - Background timeline gently fades or recedes (subtle opacity/blur transition) so focus shifts completely to the scattered photos.
   - A clear close control (`Close` button or `Esc` key, plus optional backdrop click) smoothly gathers the photos back into the parent stack and returns focus to the timeline.

2. **Top-Right Event Header**
   - Positioned consistently in the **top-right corner** of the viewport with balanced safe-area padding (`top: clamp(20px, 4vw, 48px)`, `right: clamp(20px, 4vw, 48px)`).
   - Right-aligned typography (`text-align: right`) with a comfortable max-width (`<= 380px` / `< 45ch`) so lines stay crisp and readable.
   - Displays:
     - Event Title (prominent heading)
     - Event Description (brief body copy underneath)
     - Event Date (formatted consistently as `December 12, 2026 Friday`, optional subtle treatment)
     - Subtle Close trigger (`Close` / accessible `×` icon with `aria-label="Close scattered view"`).
   - **Collision Avoidance:** Define a reserved exclusion zone around the top-right header box so randomly scattered photos avoid covering the title and description.

3. **Random Scatter Algorithm & Layout Constraints**
   - Each photo receives a randomized target position `(x, y)` and rotation angle (`deg`) across the viewport:
     - **Fresh randomness** on open (optional: allow a small "Reshuffle" action or simply re-randomize each time the event is opened).
     - **Viewport Safe Margins:** Clamp photo bounds so no photo is pushed completely off-screen or hides its center.
     - **Rotation Range:** Natural physical range (e.g., `-14deg` to `+14deg`) — lively without turning photos upside down or illegible.
     - **Soft Spread / Anti-Clumping:** Use lightweight repulsion, Poisson-disc sampling, or stratified grid jitter so photos spread across the whole screen rather than piling on top of one another in one corner.
     - **Exclude Top-Right Header Zone:** Ensure scattered photo centers (and ideally full bounds when viewport space allows) avoid the top-right title/description area.

4. **Scatter Animation**
   - **Enter:** Photos animate simultaneously from the center/origin (ideally the clicked parent stack's screen coordinates via FLIP or Framer Motion `layoutId`) outward to their randomized `(x, y, rotate)` positions.
   - Use a slight stagger (`30ms – 60ms` per photo) and a tactile spring physics curve (smooth deceleration with minimal overshoot) so it feels like tossing prints onto a table.
   - **Exit:** Photos animate smoothly back toward the origin stack as the overlay fades out and returns to the timeline.
   - Animate GPU-composited properties only (`transform`, `opacity`) to stay silky smooth even with 10–15 photos.

5. **Photo Hover Interaction & Metadata Reveal**
   - When hovering (or focusing via keyboard) a scattered photo:
     - **Focus Elevation:** Photo smoothly scales up slightly (e.g., `1.06`–`1.12`), straightens gently toward `0deg` for effortless reading, rises to the top `z-index`, and casts a deeper natural shadow.
     - **Sibling Calm (Optional):** Unhovered photos subtly dim or keep calm opacity so the active photo commands attention.
     - **Metadata Reveal Animation:** Beautifully animate the photo's **title** and **description** into view (e.g., sliding/fading glass-free caption band rising from the bottom edge of the photo frame or an integrated editorial caption bar anchored right below the print).
       - Photo Title (clear, readable)
       - Photo Description (concise supporting text)
     - Hover leave cleanly reverses the animation back to the scattered resting pose.
   - On touch devices (no true hover), **tapping** a scattered photo toggles its active/metadata state; tapping elsewhere dismisses it.

## Visual & Anti-Slop Design Guidelines (`frontend-design`)
- Let the **scatter motion** be the single bold, memorable moment of the entire experience — keep chrome, buttons, and metadata containers disciplined and quiet.
- Avoid heavy glassmorphism blur blobs or flashy neon borders on metadata overlays. Prefer crisp high-contrast caption typography integrated neatly with the photo frame.
- Respect `prefers-reduced-motion: reduce`: display photos cleanly in their spread positions with a simple opacity fade instead of flying/rotating springs.

## Responsive Behavior
- **Desktop (`>= 1024px`):** Full viewport random scatter with top-right exclusion zone and hover metadata reveal.
- **Tablet / Mobile (`< 1024px`):** Keep header readable at top-right (or full-width top bar on narrow phones `< 520px`), reduce photo widths proportionally, use tighter rotation range (`-8deg` to `+8deg`), and support tap-to-reveal metadata.

## Accessibility
- Dialog semantics: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to the event title.
- Trap focus inside the scattered view while open; return focus to the originating parent tile on close.
- Press `Escape` to close.
- Each scattered photo is focusable (`tabIndex={0}` / button) and reveals its title and description on keyboard focus just as it does on hover.

## Edge Cases
- **Large number of photos (12+):** Slightly shrink individual photo sizes based on viewport area and photo count so the screen feels curated, not overcrowded.
- **Window resize while open:** Re-clamp or smoothly re-scatter photo coordinates so nothing falls outside the new viewport dimensions.
- **Slow-loading images:** Reserve explicit aspect-ratio boxes so layout coordinates and scatter collision checks remain stable before images finish loading.

## Acceptance Criteria
- [ ] Clicking a parent tile animates its photos outward from the stack into randomized positions across the screen.
- [ ] Event title and description sit cleanly in the top-right corner and are not obstructed by scattered photos.
- [ ] Photos spread naturally across the viewport without excessive clumping or clipping off-screen.
- [ ] Hovering (or focusing/tapping on touch) a scattered photo elevates it, straightens it, and smoothly animates its title and description metadata into view.
- [ ] Closing (`Close` button, `Esc`, or backdrop click) smoothly returns the user to the timeline with focus restored to the parent tile.
- [ ] Motion respects `prefers-reduced-motion`.
