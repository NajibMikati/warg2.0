# Warg landing page pack

Everything needed to build Warg's marketing landing page with the same feel as cursor.com: the same calm, the same rhythm, product windows that work on their own, and motion that feels like real software. In Warg's own brand.

## How this was made

- **Main source:** a 60fps screen recording of cursor.com, measured frame by frame (`reference/video/`, `reference/frames/`).
- **The live site:** cursor.com opened in a real browser. Its tokens, header and dropdown CSS, keyframes and mobile menu were read directly, and its product demos were recorded at the DOM level to get their exact timing (`reference/live-site/`).
- **A1 gallery:** measured section tokens for Cursor (`reference/a1-sections/`).
- **The Warg app:** its tokens, components, mock data and screens (`reference/warg-app-screens/`), so the landing page matches the product.

## Read in this order

| File | What it covers |
|---|---|
| `00-PROMPT.md` | The prompt to paste into Claude Code |
| `01-CURSOR-TEARDOWN.md` | What Cursor does, section by section, with frame references and measured values |
| `02-NAVBAR.md` | The header: Cursor's exact behavior, Warg's version, dropdowns, mobile sheet, logo moment |
| `03-MOTION.md` | The motion system: principles, measured numbers, tokens, primitives, pointer, timeline engine |
| `04-DESIGN-TOKENS.md` | Color, type, spacing, panels, mapped from Cursor's values to Warg's |
| `05-PAGE-SPEC.md` | Every section of the Warg page, its layout, its mockup and its cue script with timings |
| `06-COPY.md` | Every string, copy rules, running and done vocabulary |
| `07-QA.md` | Definition of done, including the side-by-side motion review against the Cursor recording |
| `code/` | Working reference code: timeline engine, pointer, primitives, header, two complete mockups |
| `tools/` | Recorder, frame extractor, motion report, copy check |
| `reference/` | The video, frames, live-site captures and screenshots (see `reference/README.md`) |

## The five rules that matter most

1. The product is the visual. Every claim sits next to a working Warg window.
2. Only the product moves. Text, nav and cards are still.
3. Real-software motion: instant view swaps, small in-place reveals, shimmer while working, tense change when done.
4. Quiet type: regular weight, color for hierarchy, one accent that only means "link."
5. Honest content: integrations are not customers, no invented quotes, numbers come from the mock data module.
