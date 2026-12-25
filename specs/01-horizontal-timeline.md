# Feature Spec 01: Center Horizontal Scrollable Timeline

## Overview
A full-viewport horizontal timeline anchored along the vertical center of the screen. Users navigate chronologically by scrolling horizontally across a continuous axis that holds event anchor points.

## Goals
- Anchor the timeline axis cleanly at the vertical midpoint (`50vh`) of the viewport.
- Support smooth, intuitive horizontal scrolling across mouse wheel, trackpad, touch swipe, drag, and keyboard.
- Maintain generous negative space and clear visual hierarchy without generic dashboard chrome.
- Provide a clean foundation for alternating event tiles (see [02-parent-event-tiles.md](./02-parent-event-tiles.md)).

## Functional Requirements
1. **Viewport & Axis Placement**
   - Full-viewport container (`100vw × 100vh`) with overflow restricted to the horizontal scroll track.
   - A continuous horizontal spine/axis line spans the entire scrollable content width, vertically centered at `50%` of the viewport height.
   - Each event gets an anchor node (dot/marker) centered exactly on the horizontal axis line, connected to its corresponding parent tile above or below.
   - Horizontal padding at the start and end of the track (`>= 20vw` on desktop) so the first and last events can be scrolled comfortably toward the center of the screen.

2. **Horizontal Scroll Behavior**
   - **Trackpad / Touch:** Native horizontal scrolling (`overflow-x: auto; overflow-y: hidden`) with momentum scrolling.
   - **Mouse Wheel:** Intercept vertical wheel delta (`deltaY`) and translate it smoothly into horizontal scroll (`scrollLeft`) so desktop mouse users can scroll sideways effortlessly without holding Shift.
   - **Click-and-Drag (Desktop):** Optional pointer-drag panning along the empty timeline canvas, with grab/grabbing cursor states and distinction between a drag gesture and a tile click.
   - **Keyboard Navigation:** Support `ArrowLeft` / `ArrowRight` (and `Home` / `End`) to move focus or scroll between timeline anchor points.
   - **Snap & Scroll Feel:** Soft/proximity snap or free fluid scrolling (avoid aggressive mandatory snapping that fights trackpad momentum).

3. **Scroll Progress & Orientation Cues**
   - Minimal, non-intrusive scrollbar styling (or hidden native scrollbar paired with a hairline progress indicator along the bottom edge).
   - No cluttering hero headers, SaaS navbars, or floating pill toolbars obscuring the timeline.

4. **Data Model (Shared)**
   ```ts
   export interface TimelinePhoto {
     id: string;
     src: string;
     alt: string;
     title: string;
     description: string;
     aspectRatio?: number; // e.g., width / height for natural framing
   }

   export interface TimelineEvent {
     id: string;
     date: string;        // ISO string, e.g. "2026-12-12"
     title: string;
     description: string; // Brief subtitle/summary
     photos: TimelinePhoto[];
   }
   ```
   - Events are ordered chronologically along the axis from left to right.

## Visual & Anti-Slop Design Guidelines (`frontend-design`)
- Treat the horizontal axis as the single primary structural spine — avoid wrapping the canvas in boxes, borders, or gradient backgrounds.
- Reserve styling tokens (surface hex, ink hex, accent hex, typeface pairing) to be finalized once the subject matter/mood of the photos is chosen.
- Avoid generic defaults: no tracked-out ALL-CAPS eyebrow labels, no uniform rounded grey-shadow SaaS cards, no neon/indigo accent washes.
- Respect `prefers-reduced-motion: reduce` for programmatic smooth scrolling.

## Responsive Behavior
- **Desktop (`>= 1024px`):** Centered horizontal axis with alternating tiles positioned above and below.
- **Tablet (`768px – 1023px`):** Slightly tighter horizontal spacing between anchor points; axis stays centered.
- **Mobile (`< 768px`):** Maintain horizontal swipeable timeline or gracefully adjust tile widths so both upper and lower tiles fit comfortably within `100dvh` without clipping.

## Accessibility
- Timeline track uses semantic landmark markup (e.g., `role="region"`, `aria-label="Event timeline"`).
- Each anchor/event is reachable via keyboard (`Tab` / arrow keys) with visible focus rings.
- Scrollbar/focus behavior does not trap keyboard focus.

## Edge Cases
- **0 events:** Display a quiet, direct empty state inviting the user to add an event (no generic filler copy).
- **1 event:** Center the single anchor point cleanly within the viewport.
- **Very many events (50+):** Lazy-load offscreen images (`loading="lazy"`) and ensure smooth 60fps horizontal scrolling.

## Acceptance Criteria
- [ ] Timeline spine sits precisely at the vertical center of the viewport.
- [ ] Horizontal scrolling works smoothly with trackpad, vertical mouse wheel, touch swipe, and arrow keys.
- [ ] Dragging on the background does not accidentally trigger clicks on parent event tiles.
- [ ] First and last events can be scrolled clearly into view with balanced edge padding.
- [ ] Motion respects `prefers-reduced-motion`.
