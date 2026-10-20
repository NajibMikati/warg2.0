# Prompt for Claude Code

Unzip `warg-landing-pack.zip` at the repo root as `docs/landing/`, then paste everything below the line.

---

Build Warg's marketing landing page at `/`. It must feel as sleek as cursor.com, with the same calm, the same rhythm, product windows that work on their own, and motion that feels like real software, in Warg's own brand. This page is the front door for the self-serve free audit and for enterprise demos, so hold it to the same bar as the app.

Everything you need is in `docs/landing/`. Work in this order:

1. **Study before building.** Read `README.md`, then `01-CURSOR-TEARDOWN.md`. Watch `reference/video/cursor-scroll.mp4` by extracting frames with ffmpeg. Look at every image in `reference/frames/` (especially the `seq-*` folders, which show Cursor's animations frame by frame) and `reference/live-site/`. Read `reference/live-site/cursor-captured-css.md` and `cursor-demo-timeline.md`; these are Cursor's real values captured from the live site. The recording is the main source. When the docs and your own frame analysis disagree, trust the frames and note it in DECISIONS.md.
2. **Read the motion system.** Load the emil-design-eng skill first and keep it loaded for the whole build. Then read `03-MOTION.md` fully. Every mockup needs all four layers Cursor-style product demos have: a rich panel background, a camera that zooms to the action, a scripted pointer that clicks, and a result moment that lands with weight. Where Emil's general advice and a measured number in `03-MOTION.md` conflict, use the measured number.
3. **Read the specs.** `02-NAVBAR.md`, `04-DESIGN-TOKENS.md`, `05-PAGE-SPEC.md`, `06-COPY.md`, `07-QA.md`.
4. **Start from the reference code.** `code/` has a working timeline engine, a scripted pointer, primitives (StepLine, Reveal, Typewriter, MockupFrame, AppWindow), the header with Cursor's dropdown behavior and mobile sheet, the logo moment, the camera zoom, the panel backgrounds, all cue scripts, and two complete example mockups. It typechecks, passes the React Compiler hook rules, and was run in Chromium. Move it into the app per `code/README.md` and adapt it to the app's conventions. Do not rewrite the engine from scratch.
5. **Build in this order, checking each step against the Cursor frames before moving on:**
   1. Tokens, container, type classes. Header (desktop, dropdowns, keyboard, mobile sheet, logo moment using the new Warg logo).
   2. Static page: every section from `05-PAGE-SPEC.md` with final-state mockups, correct spacing, light and dark. Compare against `reference/frames/stops/` at 1600 wide.
   3. Mockups one by one, in this order: Feature 3 Money (start from the example), Feature 1 Approvals (start from the example), Hero, Feature 2 Agents, Feature 4 Customers, Feature 5 Slack and API, Feature 6 Audits, the three "Built for how you buy" cards. Every window is built from the app's real components with the shared mock data. Every timing comes from `code/scripts/scripts.ts`.
   4. Mobile: windows are cropped at full size showing their focus area, never scaled down (that is what Cursor does).
   5. QA per `07-QA.md`, including the side-by-side motion review: record our page with `tools/record-landing.mjs`, run `tools/motion-report.py` on both recordings, and compare frames.

Library choices (record each in DECISIONS.md):
- The app's existing `@number-flow/react` for numbers that change because of an action.
- `simple-icons` for integration logos where the brand exists; plain wordmarks otherwise.
- Prefer CSS transitions and the Web Animations API (as in the reference code). Add `motion` only if a specific effect cannot be done cleanly without it, and say which and why.
- For any component you need design inspiration for beyond the app and Cursor, use the Arc MCP (`claude mcp add --transport http arc https://uiarc.dev/api/mcp`) and https://www.beautifului.dev. Do not let those override the measured Cursor behavior or Warg's tokens.

Rules that must hold:
- Only the product moves. No text animation, no fade-in-on-scroll for sections, no parallax, no scroll-jacking, no pulsing, glowing, bouncing or overshoot.
- The header never changes on scroll: opaque, no border, no shadow, no blur.
- Every mockup plays once at 40% visibility and rests on its final state; only the hero loops. Server-render final states. Reduced motion shows final states with no pointer.
- Zero layout shift. Animate only transform, opacity and filter.
- Integrations are never presented as customers. Testimonials and blog highlights render nothing until real data exists. No invented quotes, logos or metrics.
- Copy from `06-COPY.md` only. No em or en dashes, none of the banned words. `tools/check-copy.sh` must pass.
- Do not copy Cursor's fonts, colors, paintings, logo, copy or customer names.

Definition of done: every box in `07-QA.md` is checked, the evidence is in `landing-qa/`, lint and build pass, and DECISIONS.md lists what you changed after comparing against the Cursor recording. Show me the side-by-side frames for the hero, one feature reveal and the header dropdown when you finish.
