# 02. Navbar

Warg's header copies how Cursor's header behaves, measured from the live site (`reference/live-site/cursor-captured-css.md`) and the recording (`reference/frames/nav-across-scroll.png`), in Warg's brand. Reference code: `code/nav/site-header.tsx` and `code/nav/site-header.css`.

## Behavior summary

| | Cursor (measured) | Warg (build this) |
|---|---|---|
| Position | `position: fixed; top: 0; z-index: 50; width: 100%` | same, plus `padding-top: 52px` on `<main>` |
| Height | 52px | 52px |
| Background | page color, fully opaque | `var(--landing-bg)` fully opaque |
| Blur, border, shadow | none, at every scroll position | none. Do not add a scrolled state |
| Hide on scroll | never | never |
| Container | 1300px max, 20px side padding | same |
| Links | centered on the viewport with absolute positioning | same |
| Link text | 14px, ink; hover ink at 75%; 140ms | 14px, ink; hover ink at 75%; 140ms |
| Right side | text link, outlined pill, filled pill, 8px gap | same |
| Dropdowns | per-button panel, drops 6.4px into place, 140ms | same |

## Layout

```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ [logo] Warg             Product ⌄   Customers   Pricing   Resources ⌄         Sign in (Book a demo) [Run free audit] │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
  ^ container left                ^ centered on viewport                            container right ^
```

- Left: Warg's current logo (the new logo already in the codebase), 20px tall, links to `/`. Do not redraw it; import the app's logo component.
- Center: `nav` absolutely positioned at `left: 50%; top: 50%; transform: translate(-50%, -50%)`. Items: Product (menu), Customers, Pricing, Resources (menu). Each item: `padding: 5.6px 15px`, 14px, line-height 1.5, 34px hit height, 1px transparent border (so focus and hover never shift layout).
- Right, `gap: 8px`:
  - "Sign in": plain text, 14px, `padding: 4px`, hover ink at 75%.
  - "Book a demo": outlined pill, 1px border ink at 20%, transparent bg, 27px tall, `padding: 5.6px 10.5px 5.9px`, radius 9999px. Hover bg `var(--landing-tile)`.
  - "Run free audit": filled pill, bg `var(--ink)`, text `var(--ink-inverse)`, 1px border same as bg, same size. Hover bg `var(--primary-hover)`. This is the main action of the whole site and links to the self-serve sign-up.

## Menu caret

Next to Product and Resources, a small caret (a 10px down chevron, 1.25px stroke) sits inside the button's right padding. Cursor's rule: the caret is `opacity: 0` until the button is hovered, focused or open, then fades to 1 over 140ms `cubic-bezier(.25,1,.5,1)`. When the menu is open it rotates 180deg with the same timing.

## Dropdown panel

Exact transition from Cursor:

```css
.subnav {
  position: absolute; top: 100%; left: 0;
  padding-top: 5.6px;                         /* invisible bridge so the pointer can travel down */
  opacity: 0; visibility: hidden;
  transform: translateY(-0.4rem);
  transition:
    opacity   140ms cubic-bezier(.25, 1, .5, 1),
    transform 140ms cubic-bezier(.25, 1, .5, 1),
    visibility 0s linear 140ms;               /* hide only after the fade ends */
}
.nav-item[data-open="true"] .subnav {
  opacity: 1; visibility: visible; transform: translateY(0);
  transition-delay: 0s;
}
```

- Card: bg `var(--landing-card)`, radius 8px (Warg radius, Cursor uses 4px), 1px hairline ink at 5%, shadow `0 0 16px rgba(0,0,0,.02), 0 0 8px rgba(0,0,0,.008)`, padding `9px 15px 13px`.
- Rows: 14px, 30px tall, min-width 8rem (128px), hover ink at 75%. External links end with "↗" that is `opacity: 0` and fades in on row hover (on touch devices it is always visible).
- Product (one column): Approvals, Agents, Customers, Audits, Policies, Slack app, Developer API.
- Resources (two columns of four): Docs, Changelog, Blog, Security, Help ↗, Status ↗, Careers, Contact.

## Interaction rules

Cursor's exact open/close logic is not exposed in CSS. Build it this way so it feels identical and holds up on every input type:

- Pointer: open on `pointerenter` of the item after 60ms; close on `pointerleave` of the item (button plus panel) after 120ms. If the pointer moves directly from Product to Resources, switch immediately with no close delay.
- Touch and pen: the first tap opens, a tap outside closes. The button's `href` only navigates on the second tap, or when no menu exists.
- Keyboard: buttons are real `<button aria-expanded aria-controls>`. Enter, Space and ArrowDown open and focus the first link. Arrow keys move between links. Escape closes and returns focus to the button. Tab out of the panel closes it.
- Only one menu open at a time. Opening never shifts layout.

## Logo moment (our version of the cube)

Cursor plays a 1.52s video of its cube tumbling once on the first scroll. Warg does one equivalent moment with its new logo:

- On the first scroll event of a page view (`scrollY > 8`), run once: the logo is revealed left to right with a clip-path wipe, `inset(0 100% 0 0)` to `inset(0 0 0 0)`, plus a 4px settle from the left. 650ms, `cubic-bezier(0.77, 0, 0.175, 1)`.
- If the new logo is a single-stroke drawing, a stroke draw (`stroke-dashoffset` from its length to 0, same timing) fits it better. Look at the logo, pick one, and record it in DECISIONS.md.
- Never repeat in the same page view. Skipped under reduced motion.
- Reference: `code/nav/logo-moment.tsx` wraps the real logo component as children.

## Mobile (below 768px)

Measured on Cursor at 375 wide (`reference/live-site/mobile-hero-375.jpg`, `mobile-menu-open.jpg`):

- Header: mark plus wordmark left; "Sign in" text and a menu button (two 1.5px lines, 22px wide, 7px apart) right. Hide the center links and the pills.
- Menu: full-screen sheet, `position: fixed; inset: 0`, bg `var(--landing-bg)`, z above the header. The menu button turns into an X (the two lines rotate to ±45deg over 200ms `cubic-bezier(.25,1,.5,1)`).
- Links stacked at 36px, tracking -0.02em, line-height 1.25, left aligned, 24px side padding, starting 96px from the top. Product and Resources expand in place (accordion, height 0 to auto with `interpolate-size: allow-keywords` or a measured height, 220ms ease-out); sub-links at 17px, secondary.
- Entry: the sheet fades in over 180ms; each top-level link uses `opacity 0 → 1, translateY(-4px) → 0`, 250ms `cubic-bezier(.25,1,.5,1)`, staggered 30ms.
- Bottom, pinned with 24px padding: full-width filled "Run free audit" (48px tall) and full-width outlined "Book a demo".
- Lock body scroll while open. Escape and the X close it. Closing fades the sheet out over 160ms.

## Definition of done for the header

- At every scroll position it looks identical (record a scroll and diff the top 52px: only the logo moment may change it).
- No layout shift when hovering, opening menus, or when fonts load (`font-display: swap` with Inter metrics fallback, or `next/font`).
- Keyboard-only use works for every menu.
- Lighthouse accessibility 100 for the header.
