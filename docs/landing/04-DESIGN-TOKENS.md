# 04. Design tokens

The landing page uses the Warg app's existing tokens (`app/globals.css`) plus a small set of landing-only tokens. Cursor's values are listed next to ours so you can see the intent of each choice. Ready-to-import CSS: `code/landing-tokens.css`.

## Color

| Role | Cursor | Warg landing | Notes |
|---|---|---|---|
| Page background | #f7f7f4 | `--landing-bg: var(--bg-section)` #f7f6f3 | Almost identical warmth |
| Card (dropdown, testimonial, frontier cards) | #f2f1ed | `--landing-card: var(--bg-app)` #f2f1ee | |
| Tile (logo tiles, panel fallback) | #e6e5e0 | `--landing-tile: var(--bg-selected)` #eae8e3 | |
| Ink | #26251e | `--ink` #1c1b19 | |
| Secondary text | ink at 60% | `--ink-secondary` #67645e | Use for feature descriptions |
| Tertiary text | ink at 40% | `--ink-tertiary` #9c988f | Durations, meta |
| Hairline | ink at 5% | `color-mix(in oklab, var(--ink) 6%, transparent)` | |
| Outlined button border | ink at 20% | `color-mix(in oklab, var(--ink) 20%, transparent)` | |
| Filled button | #26251e, hover #3b3a33 | `--primary` #1c1b19, hover `--primary-hover` #2e2c29 | |
| Accent (links only) | #f54e00 | `--accent` petrol #1d5c6b | Never a fill, except one primary button per mockup inside the product UI where the app already uses it |
| Positive diff | #1f8a65 | `--approved-solid` #2e8a55 | "+$84.00 matched" |
| Negative diff | #cf2d56 | `--rejected-solid` #b8402f | "Refunded twice" |

### Mockup panel backgrounds

Cursor sets each app window on a painting, and that is a large part of why its page feels rich. Warg's panels must feel just as rich, never like a flat colored box. Each panel (`code/motion/panel.tsx`) has four layers:

1. Base color from the six onboarding carousel colors (table below).
2. A painterly image in that color family: soft, abstract, textured (brush, paper or plaster texture, gentle light), no recognizable objects, no people, no text. Generate or commission six, one per tone, 2400px wide, AVIF or WebP under 180KB each, saved in `public/landing/panels/<tone>.avif`. Until they exist, the panel works without them.
3. Two soft light pools (large radial gradients at low contrast: a lighter tint top-left, a deeper shade bottom-right) so the window looks lit.
4. Grain at about 7% opacity, `mix-blend-mode: overlay`.

Nothing in the panel moves. Each section gets one tone, in this order:

| Section | Panel color |
|---|---|
| Hero | petrol #16454F |
| Feature 1, Approvals | stone #E7E2D9 |
| Feature 2, Agents | mist #DCE4E3 |
| Feature 3, Money | sage #59684F |
| Feature 4, Customers | clay #7C4F3E |
| Feature 5, Slack and API | ink #1C1B19 |
| Feature 6, Audits | stone #E7E2D9 |

The app window on dark panels stays in light theme. Add a soft window shadow on all panels: `0 1px 2px rgba(0,0,0,.06), 0 12px 32px -8px rgba(0,0,0,.18)` on dark panels and `0 1px 2px rgba(0,0,0,.04), 0 12px 32px -12px rgba(0,0,0,.12)` on light ones.

### Dark mode

The landing page follows the app's `[data-theme="dark"]` tokens. Panels keep their carousel colors. Windows inside panels switch to the app's dark theme. Check every section in both themes.

## Typography

Font: Inter variable with optical sizes (`@fontsource-variable/inter/opsz.css`), `font-feature-settings: "cv11", "ss01", "calt"`; numbers in mockups also get `"tnum"`. Mono: IBM Plex Mono, only for IDs, amounts in tables, durations and code. No serif anywhere.

| Use | Cursor | Warg |
|---|---|---|
| Hero H1 | 26px / 1.25, 400, -0.0125em | 28px / 1.25, 400, -0.015em (Inter runs slightly smaller than CursorGothic) |
| Feature title and description | 22px / 1.3, 400, -0.005em, same size, color differs | 22px / 1.3, 400, -0.01em; title `--ink`, description `--ink-secondary` |
| Section title ("Built for how you buy") | 22px | 22px, 400 |
| Pause headline | about 30px, centered | 32px / 1.2, 400, -0.02em, centered |
| Final CTA | 72px, -0.03em | 72px / 1.05, 400, -0.035em (48px under 768px) |
| Body, testimonial quote | 16px / 1.5 | 16px / 1.5, 400 |
| Nav, buttons | 14px | 14px, 400 (filled button 450) |
| Logo wall label | 14px secondary | 14px `--ink-secondary`, centered |
| Learn link | 16px accent | 16px `--accent`, arrow "→" with a 2px nudge right on hover, 140ms |
| Mockup UI | 11, 12, 13px | use the app's real component sizes, rendered at 100% inside the window |

Weight is never the hierarchy. Hierarchy comes from size and color. Do not bold feature titles.

## Spacing and layout

| | Cursor | Warg |
|---|---|---|
| Container | 1300px | 1300px, 20px side padding (24px under 768px) |
| Header | 52px | 52px |
| Hero padding | 112px top, 67px bottom | 112px top, 64px bottom |
| Section padding | 67.2px block | 64px block; 96px above the pause headline and the final CTA |
| Feature block height | about 715px | 680 to 720px at 1440 wide |
| Gap between feature blocks | about 90px | 88px |
| Feature grid | text column about 30%, panel about 70% | `grid-template-columns: 4fr 9fr` with 48px gap; flip order on alternate blocks |
| Card gap | 10px | 10px |
| Radius | 4px almost everywhere | 8px panels, tiles, cards, dropdown; 12px app windows; 9999px pills |

## Grain texture

Reuse the sign-in carousel's grain (the SVG `feTurbulence` noise already in the codebase). If it does not exist as a reusable component yet, create `components/landing/grain.tsx`: an absolutely positioned SVG with `baseFrequency="0.8"`, `numOctaves="3"`, `stitchTiles="stitch"`, at 6% opacity with `mix-blend-mode: overlay`, `pointer-events: none`. Never animate it.
