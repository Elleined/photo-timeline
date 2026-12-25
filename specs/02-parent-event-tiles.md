# Feature Spec 02: Alternating Parent Event Tiles & Photo Stack

## Overview
Each event on the timeline is represented by a parent tile anchored to its point on the horizontal axis, alternating above and below the center line. Each parent tile displays a formatted date, title, brief description, and a stacked pile of photos with a tactile hover animation.

## Goals
- Visually alternate event tiles **up** (above the axis) and **down** (below the axis) to create rhythm and avoid horizontal crowding.
- Present date, title, and brief description clearly with strong typographic hierarchy.
- Display the event's photos as a layered physical stack that fans out or shifts playfully on hover, inviting the user to click and open the scattered view (see [03-scattered-photo-view.md](./03-scattered-photo-view.md)).

## Functional Requirements
1. **Alternating Layout & Connector**
   - Events alternate placement by index:
     - Even index (`0, 2, 4, ...`) → **Above** the center timeline axis (`up`).
     - Odd index (`1, 3, 5, ...`) → **Below** the center timeline axis (`down`).
   - A crisp connector stem (vertical line) links the parent tile to its circular/geometric anchor point on the timeline axis.
   - Anchor point subtly highlights when its parent tile is hovered or focused.

2. **Content Hierarchy (Strict Order)**
   Inside each parent tile's text block, render elements in this exact vertical order:
   1. **Date** (top, above the title)
      - Format: Full month name, day, year, and full weekday — e.g.:
        `December 12, 2026 Friday`
      - Generated programmatically via `Intl.DateTimeFormat` so it stays accurate for any valid ISO date string (parse as local date or UTC consistently to prevent off-by-one weekday shifts!).
   2. **Title** (primary heading)
      - Clear, prominent display weight/size.
   3. **Brief Description** (subtitle)
      - Concise supporting text underneath the title (recommended max ~2–3 lines or ~80 characters per line for scannability).

   - Keep text alignment intentional and consistent (e.g., left-aligned beside/under the photo stack, or stem-aligned).

3. **Photo Stack Component**
   - Displays a layered deck of photos belonging to the parent event.
   - If an event has many photos, cap the visible stack preview (e.g., top 3–5 photos) while preserving the full list for the scattered view.
   - Each card in the stack has a subtle, deterministic pseudo-random rotation (e.g., seeded by event/photo ID so rotations don't jitter on re-render) and layered `z-index`.
   - Maintain crisp framing (e.g., thin photo border/mat or clean edge) with natural subtle shadow depth to distinguish overlapping layers.

4. **Hover & Focus Animation**
   - On pointer hover (or keyboard focus-visible) of the parent tile:
     - The stacked photos smoothly fan out / separate slightly (small `translateX`, `translateY`, `rotate`, and subtle `scale` deltas) using a spring or snappy ease-out curve.
     - The top photo may lift slightly (`z-index` / shadow shift).
     - The timeline anchor dot scales up or shifts to the active accent color.
   - Returning from hover cleanly restores the resting stack position with zero layout shift (animate `transform` and `opacity` only for 60fps performance).

5. **Click / Activate Trigger**
   - Clicking anywhere on the parent tile (text block or photo stack) or pressing `Enter` / `Space` while focused transitions the event into the **Scattered Photo View** ([03-scattered-photo-view.md](./03-scattered-photo-view.md)).
   - Emit/store the bounding rects of the stacked photos before transition so the scatter animation can originate directly from the clicked stack position (FLIP / shared-element continuity).

## Date Formatting Helper (Reference)
```ts
export function formatTimelineDate(isoDate: string): string {
  // Parse YYYY-MM-DD without UTC midnight drift
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);

  const monthDayYear = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);

  const weekday = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
  }).format(date);

  return `${monthDayYear} ${weekday}`; // e.g. "December 12, 2026 Friday"
}
```

## Visual & Anti-Slop Design Guidelines (`frontend-design`)
- Do **not** put the date in ALL-CAPS tracked-out micro-labels or add unnecessary eyebrow prefixes. Let `December 12, 2026 Friday` read naturally in sentence/title case.
- Do **not** wrap the entire parent tile in a generic rounded white SaaS card with heavy grey shadows. Let the typography sit cleanly on the canvas next to the tangible photo stack.
- Avoid accenting a single word in the title with italics or a different color.
- Ensure the stem + anchor point feels like an architectural/editorial mark rather than a loud glowing button.

## Edge Cases
- **1 photo:** Render as a single slightly tilted photograph with a gentle lift on hover (no broken stack offsets).
- **0 photos:** Render the date, title, and description cleanly with a restrained placeholder state (or hide the stack cleanly).
- **Long titles / descriptions:** Truncate descriptions gracefully (`line-clamp`) on the timeline tile while showing the full text in the expanded view.

## Accessibility
- Each parent tile is an interactive `<button>` (or has equivalent accessible button semantics) with an explicit `aria-label` (e.g., `"Open December 12, 2026 Friday — <Title>, <N> photos"`).
- Keyboard focus triggers the same subtle active cue as hover.
- Respect `prefers-reduced-motion: reduce` by replacing fan-out motion with a simple border/outline/opacity cue.

## Acceptance Criteria
- [ ] Parent tiles strictly alternate above (even) and below (odd) the center timeline spine.
- [ ] Each tile displays a visible stem connecting it to its point on the timeline.
- [ ] Text order is strictly: Date (`December 12, 2026 Friday` format) → Title → Brief Description.
- [ ] Stacked photos use deterministic resting angles and smoothly fan out on hover/focus.
- [ ] Clicking or pressing `Enter`/`Space` opens the scattered view for that specific event.
