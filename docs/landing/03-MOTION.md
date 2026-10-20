# 03. Motion

This is the most important file in the pack. The page only feels like Cursor if the motion feels like Cursor. Read the emil-design-eng skill as well; where it and this file disagree on a specific number, this file wins because these numbers were measured from Cursor.

Sources: `reference/live-site/cursor-demo-timeline.md` (DOM timings recorded live), `reference/live-site/cursor-captured-css.md` (keyframes and transitions from Cursor's CSS), `reference/frames/seq-*` (60fps frame sequences), `reference/video/motion-measurements.csv`.

Reference code: `code/motion/`.

---

## 1. The principles

1. **Only the product moves.** Headlines, paragraphs, buttons, logos, cards and the nav do not animate on scroll. The one exception is the logo moment (`02-NAVBAR.md`).
2. **Motion shows Warg doing its job.** Every animation is a real thing happening: a check running, a decision appearing, a row matching, a promise being kept. If an animation does not depict product behavior, delete it.
3. **Real-software timing.** Views swap instantly. New content fades in place with a tiny settle. Running work shimmers. Finished work changes tense.
4. **Play once, rest readable.** Each mockup plays when it enters view and stops on its final state so people can read it. Only the hero loops.
5. **Transform and opacity only** (plus a small `filter: blur` on reveals). No animating width, height, top, left or layout.
6. **Nothing decorative.** No pulsing dots, no glowing borders, no bouncing, no overshoot springs, no scaling in from zero (results start at .96), no rotate-in, no parallax, no scroll-jacking, no counters that roll up for show.

---

## 2. Measured values (the source of every default below)

| Behavior | Cursor measured | Where from |
|---|---|---|
| Standard UI transition | 140ms `cubic-bezier(.25,1,.5,1)` | live CSS `--duration`, `--ease-out-spring` |
| Slow transition | 250ms | live CSS `--duration-slow` |
| Dropdown | opacity plus translateY(-6.4px → 0), 140ms | live CSS |
| Output block reveal | opacity 0 → 1 in about 200ms, translateY about 8px → 0 over about 350ms, ease-out, slight blur clearing | video 60fps, `seq-agent-output-reveal` |
| Primary button inside a revealed block | reaches full color 50 to 100ms after the text | video |
| View swap (select another item) | 1 frame, no transition | video, `seq-hero-task-switch` |
| Media replace | opacity crossfade about 600ms | video, `seq-video-crossfade` |
| Step cadence | new step about every 700ms, gaps uneven | live DOM timeline |
| Running indicator | glyph swaps filled/hollow every 240ms, or shimmer text 1.6s linear infinite | live DOM and CSS |
| Running to done | text changes tense in the same frame the next step appears; duration chip ("2s") appears | live DOM |
| Parallel items | added 200ms apart; their status updates 200ms apart | live DOM |
| Selection marker | moves about every 500ms, then a checkbox ticks | live DOM |
| Typing | 44ms per character | live DOM |
| Cycling demo | one change every 2000ms | live DOM (model picker) |
| Small rises inside mockups | 2px (`fadeSlideUp`), 4px (`navItemSlideIn`) | live CSS |
| Check mark in | opacity 0, scale(.4) → 1, 280ms `cubic-bezier(.22,1,.36,1)` | live CSS (`receipt-check`) |
| Row enter | opacity 0, translateX(-10px) → 0, 450ms `cubic-bezier(.22,1,.36,1)` | live CSS (`row-enter`) |
| Logo moment | once, 1.52s, on first scroll | live site |

---

## 3. Warg motion tokens

Put these in CSS (`code/motion/motion.css`) and use them everywhere. Never type a raw duration in a component.

```css
:root {
  --dur-instant: 0ms;      /* view swaps */
  --dur-fast:    140ms;    /* hover, dropdown, caret, small state changes */
  --dur-base:    250ms;    /* accordions, menu items */
  --dur-reveal:  320ms;    /* output blocks */
  --dur-media:   600ms;    /* crossfades of charts, images, video */

  --ease-ui:     cubic-bezier(.25, 1, .5, 1);     /* Cursor's ease-out-spring, no overshoot */
  --ease-reveal: cubic-bezier(.22, 1, .36, 1);    /* settles softly */
  --ease-move:   cubic-bezier(.65, 0, .35, 1);    /* pointer travel, logo draw */
  --ease-linear: linear;                           /* shimmer, spinners */

  --rise-xs: 2px;  --rise-sm: 4px;  --rise-md: 8px;
}
```

---

## 4. Primitives (build each once, reuse everywhere)

### 4.1 Step line (running → done)
A row in an agent or policy-check trace.
- Running: `[status glyph] Checking refund policy` with the text in the shimmer style (4.2). The glyph is Warg's spinner (the app's existing `Spinner`, 14px) rotating 900ms linear infinite, or, to match Cursor more closely, a hexagon glyph that swaps filled ⬢ / hollow ⬡ every 240ms. Pick one for the whole site and record it in DECISIONS.md. Recommendation: the app's existing ring spinner, so the landing page and the product match.
- Done: in the same frame, the text becomes past tense with the verb in ink and the object in secondary: `Checked` `refund policy`, followed by a duration chip `0.4s` in tertiary, 11px mono. The glyph becomes a static small check (the check itself does not animate).
- No transition between running and done. The swap is the animation.
- Copy rule: every running label is a present participle (Checking, Matching, Reading, Comparing, Drafting) and has a past form (Checked, Matched, Read, Compared, Drafted).

### 4.2 Shimmer text
Cursor's exact recipe, with Warg ink:
```css
.shimmer {
  color: color-mix(in oklab, var(--ink) 40%, transparent);
  background: linear-gradient(90deg,
    color-mix(in oklab, var(--ink) 40%, transparent) 0%,
    color-mix(in oklab, var(--ink) 40%, transparent) 30%,
    color-mix(in oklab, var(--ink) 92%, transparent) 55%,
    color-mix(in oklab, var(--ink) 40%, transparent) 70%,
    color-mix(in oklab, var(--ink) 40%, transparent) 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text; background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: shimmer 1.6s linear infinite;
}
@keyframes shimmer { from { background-position: 200% 0 } to { background-position: -200% 0 } }
```
Only on text that represents work in progress. Stop it (remove the class) the moment the step finishes.

### 4.3 Reveal group
For a block of new output that arrives at once (evidence list, policy match, decision card, suggestion card, report section).
- Whole group: `opacity 0 → 1`, `translateY(var(--rise-md)) → 0`, `filter: blur(2px) → blur(0)`, `var(--dur-reveal) var(--ease-reveal)`.
- The primary button inside the group gets the same animation delayed 80ms.
- Reserve the group's final height before it appears (render it with `visibility: hidden` or fixed height) so nothing below jumps. Zero layout shift is mandatory.

### 4.4 Row enter (lists that fill in)
Reconciliation rows, timeline events, agents list.
- Each row: `opacity 0 → 1`, `translateY(var(--rise-xs)) → 0`, 200ms `var(--ease-ui)`, staggered 200ms (Cursor's parallel item cadence). For more than 6 rows use 120ms stagger so the whole list completes in under 1.2s.
- Cursor also uses a sideways variant (`translateX(-10px)`, 450ms, `--ease-reveal`) for agent rows. Use it only for the Agents mockup, where rows represent agents joining.

### 4.5 View swap
Selecting another item in a sidebar, queue, tab or list replaces the content in one frame. No crossfade, no slide. The selected row's background changes with `var(--dur-fast)` just before (about 60 to 100ms) the swap, like a real click.

### 4.6 Media crossfade
Charts updating, a report page turning, an image replacing another: opacity crossfade over `var(--dur-media)` linear. Both layers stacked; never fade through empty.

### 4.7 Typing
Text typed into an input or a Slack reply: 44ms per character, constant, with a 1px caret that blinks at 530ms on/off while idle and stays solid while typing. Pause 350ms before typing starts and 250ms after it ends before the next cue.

### 4.8 Selection marker and checkbox
A highlight bar (bg `var(--bg-selected)`, 4px radius) moves between options with `transform: translateY` over `var(--dur-fast) var(--ease-ui)`, about every 500ms, then the checkbox fills: border to solid, check path draws over 160ms.

### 4.9 Cycling card
For a small card that rotates through examples (the vendor picker in "Built for every vendor"): one change every 2000ms, the check mark moves with the selection, a view swap (4.5), not a fade. Pause cycling when off screen and when the tab is hidden.

### 4.10 Count change
When a number in a mockup changes as a consequence of an action (Queue 12 → 11, Auto-approve limit $100 → $150): use the app's existing `@number-flow/react`, 400ms, `var(--ease-reveal)`. Never roll numbers up on scroll for show.

### 4.11 Status badge change
Waiting → Approved: the badge's background and text color transition over `var(--dur-fast)`; the label text swaps in the same frame. No scale, no pop.

### 4.12 Scripted pointer
Cursor's live demos include a pointer moving across the app. Warg uses one in the hero and in the Approvals, Slack and Audits mockups so the visitor sees a person (or Warg) act.
- Look: 18px arrow, ink fill, 1.5px white outline, shadow `0 1px 2px rgba(0,0,0,.18)`. Optional 11px name tag "Priya" in a small ink pill 6px below and right of the tip in the hero only.
- Travel: from its current point to the center of a target element (measured live with `getBoundingClientRect`, relative to the mockup), along a gentle arc: quadratic curve whose control point is offset perpendicular to the path by 12% of the distance. Duration `clamp(450ms, distance * 1.1ms, 800ms)`, `var(--ease-move)`.
- Hover: when it arrives, the target takes its hover style 60ms later. Wait 180ms.
- Click: pointer `scale(1 → 0.88 → 1)` over 180ms; the target shows its `:active` pressed style for 120ms; the result cue fires at the end of the press.
- Leave: after the last action in a script, drift 40px down-right and fade out over 300ms so it never covers the result.
- Never block content the visitor needs to read. Never move faster than 800px per 500ms.
- Hidden under reduced motion and on screens narrower than 768px (mobile shows the final states only).

---

## 5. The timeline engine

Every mockup is a pure function of "which cues have fired." Build one small engine (`code/motion/use-cue-timeline.ts`) and drive every mockup with it.

```ts
const cues = [
  { id: "arrive",      at: 0 },
  { id: "check-1",     at: 700 },
  { id: "check-2",     at: 1300 },
  { id: "decision",    at: 2100 },
  { id: "pointer-go",  at: 2600 },
  { id: "approve",     at: 3500 },
  { id: "suggestion",  at: 4300 },
] as const;

const { ref, has, done } = useCueTimeline(cues, { trigger: "in-view", loop: false });
// render: has("check-1") ? <StepDone .../> : <StepRunning .../>
```

Rules the engine enforces:
- **Trigger** when 40% of the mockup is visible (IntersectionObserver, threshold 0.4). Plays once. After the last cue, the mockup stays on its final state.
- **Clock** is `requestAnimationFrame` with `performance.now()`, not chained `setTimeout`s, so timing stays accurate and pausable.
- **Pause** while `document.hidden` is true, and (for looping mockups) while less than 10% visible. Resume where it stopped.
- **Loop** (hero only): after the last cue, hold `holdMs` (2500ms), then reset to the first cue as a view swap (instant) and play again.
- **Reduced motion**: every cue counts as fired on mount. The mockup renders its final state immediately. No pointer, no shimmer.
- **SSR**: the server renders the final state (all cues fired), so the page is complete and crawlable without JavaScript, and there is no flash. On hydration, if the mockup is below the fold and motion is allowed, it resets to the first cue before it is ever visible. If it is already in view on load (the hero), it starts from the first cue after fonts are ready.
- **No layout shift**: every mockup has a fixed size at each breakpoint; cues only change what is inside.

---

## 6. Accessibility and performance

- `prefers-reduced-motion: reduce` handled globally (final states, no pointer, no shimmer, no logo moment, no menu item stagger; keep plain opacity fades of 150ms or less).
- Mockups are decorative demonstrations: wrap each in `role="img"` with an `aria-label` that describes what it shows ("Warg approving a $240 refund after checking policy and order history"), and mark the inner tree `aria-hidden` so screen readers do not read fake UI.
- Interactive controls inside mockups are not focusable (`tabindex="-1"`, `inert` on the mockup root).
- Animate only `transform`, `opacity`, `filter`. Add `will-change` only during an animation, never permanently.
- Pause everything off screen. Total main-thread time from mockup animations under 2ms per frame on a mid-range laptop.

---

## 7. Do and don't

| Do | Don't |
|---|---|
| Swap views instantly | Crossfade between screens |
| Fade new output in place with an 8px settle | Slide content in from off screen |
| Shimmer the text of running work | Pulse a colored dot |
| Change tense to show completion | Pop a big green checkmark |
| Let the hero loop calmly with a 2.5s hold | Loop every mockup forever |
| Keep the final state readable | Fade the result away |
| Use the same timing tokens everywhere | Tune each animation by eye with new numbers |

---

## 8. The four layers every mockup has (Cursor-style product demo)

Every feature mockup and the hero combine four layers. A mockup missing one of them is not done.

| Layer | What it does | Reference |
|---|---|---|
| Background | The window sits on a rich panel: base color, optional painterly image, two soft light pools, grain. Never flat, never animated | `code/motion/panel.tsx`, `04-DESIGN-TOKENS.md` |
| Camera | Zooms toward the part of the window where the action happens, then back out so the result reads in context | 4.13 below, `code/motion/camera.tsx` |
| Pointer | A named pointer travels on an arc, hovers, presses and leaves | 4.12, `code/motion/scripted-pointer.tsx` |
| Result | The outcome lands with weight: from scale .96 with blur, origin-aware, then a one-time tint sweep on its status chip | 4.14 below |

Typical rhythm for one action: steps run (shimmer) → camera zooms in (800ms) → pointer travels (450 to 800ms) → hover (60ms) → press (180ms) → result lands (380ms) → camera zooms out (600ms) → pointer leaves → rest on the final state.

### 4.13 Camera
- Wraps the window and the pointer, so they zoom together like a screen recording.
- Zoom in: 800ms. Zoom out: 600ms. Exits are faster than entries (Emil). Easing `cubic-bezier(0.77, 0, 0.175, 1)` (strong ease-in-out, for movement on screen).
- Scale 1.1 to 1.18, never more. The target is centered but the content never pans past an edge of the panel.
- Animate `transform` only (`translate(...) scale(...)`, `transform-origin: 0 0`), via the Web Animations API so it stays off the main thread.
- One zoom per action. Never zoom on lists that fill in (Agents), and never end a mockup zoomed in: the final state is always the wide shot.
- Reduced motion: no camera movement.

### 4.14 Result moment
- The outcome card (Approved, Blocked, Policy updated, Signed) uses `Reveal variant="result"`: opacity 0, `translateY(6px) scale(.96)`, `blur(4px)` → none, 380ms `cubic-bezier(0.23, 1, 0.32, 1)`. Never from `scale(0)`.
- Origin-aware: set `--result-origin` toward the control that caused it (the button above means `50% 0%`).
- 220ms after landing, its status chip gets a one-time tint sweep (`clip-path: inset(0 100% 0 0)` → `inset(0)`, 420ms). This is the only flourish on the page and it only happens on outcomes.
- Buttons inside mockups show `scale(0.97)` on the scripted press (Emil's press feedback), 120ms.

### Emil rules applied here
- Custom curves only: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` for entrances, `cubic-bezier(0.77, 0, 0.175, 1)` for on-screen movement (camera, pointer, logo). Never `ease-in`.
- Stagger small items 30 to 80ms; use Cursor's 200ms only for parallel work (agents spawning, rows matching).
- Blur bridges crossfades (2 to 4px, never more than 20px).
- Gate real hover effects behind `@media (hover: hover) and (pointer: fine)`.
- Review every mockup in slow motion (DevTools Animations panel at 10%) and frame by frame before calling it done.
