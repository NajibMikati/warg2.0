# 01. Cursor teardown

What cursor.com does, section by section, and why it works. Sources: the screen recording (`reference/video/cursor-scroll.mp4`, 1600x1000, 60fps, 23.2s), the live site (`reference/live-site/`), and A1's measured section tokens (`reference/a1-sections/`). Every number here was measured; where something could not be seen, it says so.

Frame references point to `reference/frames/`. `stops/` holds one frame per resting scroll position.

---

## The feel in one paragraph

A warm off-white page (#f7f7f4) with near-black ink (#26251e) and one accent (orange #f54e00) that only ever means "click here." One sans-serif in regular weight. Small headlines. Lots of space. The only pictures are the product itself, rendered as live HTML app windows sitting on painted backgrounds, and they quietly do real work while you watch. Text never moves. Nothing glows, bounces or pulses. It reads like a calm, expensive tool, not a startup landing page.

## Global measurements

| Thing | Value |
|---|---|
| Page background | #f7f7f4 |
| Ink | #26251e; secondary text is ink at 60%, tertiary ink at 40% |
| Accent | #f54e00, text links only, never a background |
| Container | 1300px max, centered (at 1600 wide the logo starts at x=150) |
| Radius | 4px on nearly everything (cards, tiles, panels, dropdown); buttons are full pills |
| Section rhythm | 67.2px block padding; hero 112px top; final CTA 134px bottom |
| Font | one sans (CursorGothic), weight 400 everywhere; mono only inside product mockups |
| Shadows | almost none. Dropdown shadow is `0 0 1rem #00000005, 0 0 .5rem #00000002` |
| Motion budget | nav: none. Text: none. Only the product windows and the logo move |

## Scroll behavior (from the recording)

The recording scrolls in eight separate pushes of 1.2 to 1.5s with ease-in-out, separated by complete stillness. That rhythm is the person recording, not the site. `reference/video/motion-measurements.csv` lists every 100ms: pixel change, scroll speed and whether the page was scrolling, still, or animating a component. The site has no scroll-jacking, no parallax, no sticky storytelling sections and no fade-in-on-scroll for text. Content is simply there when you arrive.

---

## Section by section

### 1. Header (all frames; `frames/nav-across-scroll.png`)
Fixed, 52px tall, opaque page-colored background, no border, no shadow, identical at every scroll position. Logo left, links centered on the viewport, three levels of action on the right (text, outlined pill, filled pill). Full spec and Warg version in `02-NAVBAR.md`.

The cube logo tumbles once on the first scroll (`frames/seq-logo-tumble/`, 45 frames at 30fps; summary in `_strip-summary.png`). It is a 1.52s pre-rendered video laid over the SVG, faded in over 500ms, played once, faded out. It never plays again.

### 2. Hero (`stops/stop-00`, `a1-sections/01-hero.png`, `live-site/desktop-hero-with-product-dropdown-open.jpg`)
- Left aligned. H1 is 26px, weight 400, line-height 1.25, tracking -0.0125em, two lines: "Cursor is your coding agent for building ambitious software." It is deliberately small; the product below is the headline.
- Two pill buttons: filled ink "Download for macOS ↓", soft gray "Request a demo →". About 40px tall at this size.
- Below: a full-container-width panel (4px radius) with a painting background and the desktop app on top, with a second window (the CLI) overlapping its lower right. The app window has traffic-light dots, a 12px title bar label, a task sidebar ("In progress", "Ready for review"), an agent thread, and a browser preview.
- Animation (`frames/seq-hero-task-switch/`): the selected sidebar task changes, and the thread plus preview swap to that task in a single frame. Before the swap, the row's selected background appears. Running tasks show a small rayed spinner and a gray sub-line ("Generating plan", "Reading docs"). Finished tasks show a check and a time ("now", "10m").
- On mobile the window is not shrunk. It stays at desktop size and is cropped by the panel edge (`live-site/mobile-hero-375.jpg`).

### 3. Logo wall (`stops/stop-01`)
"Trusted every day by teams that build world-class software" (14px, centered, secondary), then 8 equal tiles (#e6e5e0 family, 4px radius, about 100px tall at desktop) with monochrome logos at 80% opacity. 4x2 grid on mobile. The site supports flipping tiles in place on the X axis (0.6s ease-in-out) to cycle logos; it was static during the recording.

### 4. Feature blocks (`stops/stop-01` to `stop-04`, `a1-sections/02-feature-sections.png`)
Four or five blocks, alternating text left/right. Each block is about 715px tall with about 90px between blocks.
- Text: title and description at the same size (22px), title ink, description ink at 60%. No bold. Then "Learn about X →" in orange. Three short lines total.
- Panel: a large tinted panel (painting or flat gray #d9d5cf / #b6b9be measured by A1) holding one app window, offset so the window bleeds toward one edge.
- Blocks seen: "Agents turn ideas into code" (plan and question flow), "Works autonomously, runs in parallel" (cloud agent with video walkthrough), "In every tool, at every step" (Slack thread plus terminal, with a copyable `curl https://cursor.com/install -fsS | bash` line under the text), "Automate repetitive work" (automation card with triggers, prompt and tools), and on the live site "Magically accurate autocomplete" (code editor with ghost text).
- Animation (`frames/seq-agent-output-reveal/`, summary `_strip-summary.png`): the mockup starts when it enters view. Steps resolve from running to done ("Searching expose patterns" becomes "Searched expose patterns"), then the output block (file card, message, question card) appears as one group: opacity 0 to 1 over about 200ms with an 8px upward settle over about 350ms. The orange Continue button reaches full color last. The cloud agent block crossfades a thumbnail into a video over about 600ms (`frames/seq-video-crossfade/`).

### 5. Pause headline (`stops/stop-05`)
"The new way to build software." Centered, larger (about 30px), alone with generous space. The only centered statement before the final call to action. It resets the reader before social proof.

### 6. Testimonials (`stops/stop-06`, `a1-sections/03-testimonials.png`)
3x2 grid of tiles (#f2f1ed family, 4px radius, 10px gap). Quote in 16px ink at the top, then a small round photo, name, and title in secondary at the bottom. No stars, no carousel, no logos. The names carry it.

### 7. "Stay on the frontier" (`stops/stop-06` to `07`, `a1-sections/04-stay-on-the-frontier.png`)
Section title at 22px, left aligned. Three cards: title, one line of secondary text, orange link with ↗, and a live visual underneath (a model picker cycling its selection every 2s, a codebase search showing "Searched / Searching" lines, a photo). Each card answers a buyer objection.

### 8. Company (`stops/stop-08`)
A wide documentary photo of the team working and one sentence: "Cursor is an applied research team focused on building the future of software development." Makes the brand human right before the ask.

### 9. Recent highlights (`stops/stop-08`)
Four blog cards: date and category in secondary, title in ink, author avatars and read time. "View all blog posts →". Shows constant shipping.

### 10. Final CTA (`stops/stop-09`)
"Try Cursor now." about 72px, centered, tracking -0.03em, the largest type on the page. One filled pill. Then a plain multi-column footer.

---

## What makes it feel expensive (the rules to copy)

1. **The product is the visual.** No illustrations, icons or abstract shapes. Every claim sits next to a working window that proves it.
2. **The windows work on their own.** Steps resolve, outputs appear, selections change, text types. The page shows the product doing its job.
3. **Motion is real-software motion.** Views swap instantly. New content fades in place with a tiny settle. Running work shimmers or blinks a glyph. Finished work changes tense. Nothing slides in from off screen.
4. **Type is quiet.** Regular weight, small sizes, color does the hierarchy (ink vs 60% ink), not weight.
5. **One accent, one meaning.** Orange is only ever a link.
6. **A repeating rhythm.** Text, window, space. After one block you know how to read the page.
7. **Layered trust.** Logos, then the product, then famous names, then the team, then recent releases, then the ask.
8. **Restraint everywhere else.** The nav never changes. Cards are flat. Shadows are nearly invisible. 4px radius keeps everything crisp.

## What Warg must NOT copy

CursorGothic, the orange, the paintings, the cube logo, Cursor's copy, or their customer logos and quotes. We copy the structure, the rhythm, the motion rules and the restraint, and we fill them with Warg's own brand and product.
