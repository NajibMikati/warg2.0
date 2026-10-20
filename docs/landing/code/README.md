# Reference code

Working reference implementations of the hard parts. They typecheck under TypeScript strict, pass `eslint-plugin-react-hooks` 7 (the React Compiler rules Next 16 uses), and were run in Chromium: the money example plays its cues on scroll, the approvals example zooms in to 1.14x, its pointer travels, hovers, lands on the button while the camera moves, clicks and leaves on schedule, the result lands and the camera returns to the wide shot, and with reduced motion both render their final state immediately.

Use them as the starting point, adapt them to the app's conventions, and replace the plain markup in the examples with the app's real components.

| File | What it is | Put it at |
|---|---|---|
| `landing-tokens.css` | Landing tokens, container, type classes, pill buttons | `app/(marketing)/landing.css` (import after globals) |
| `motion/motion.css` | Motion tokens, shimmer, spinner, reveal, caret, reduced motion | same stylesheet or `components/landing/motion/motion.css` |
| `motion/timing.ts` | Measured timing constants, `Cue` type, `offset`, `typingDuration` (server safe) | `components/landing/motion/` |
| `motion/use-cue-timeline.ts` | The timeline engine (03-MOTION.md section 5) | `components/landing/motion/` |
| `motion/use-reduced-motion.ts` | Reduced motion and wide-screen hooks | `components/landing/motion/` |
| `motion/scripted-pointer.tsx` | The scripted pointer (03-MOTION.md 4.12) | `components/landing/motion/` |
| `motion/primitives.tsx` | StepLine, Reveal, Typewriter, MockupFrame, AppWindow | `components/landing/motion/` |
| `scripts/scripts.ts` | Every cue script from 05-PAGE-SPEC.md | `components/landing/scripts.ts` |
| `examples/money-mockup.tsx` | Full example: steps, rows, reveal | pattern for every mockup |
| `examples/approvals-mockup.tsx` | Full example with the pointer and NumberFlow | pattern for pointer mockups |
| `nav/site-header.tsx` + `.css` | Header with Cursor's dropdown behavior, keyboard support and mobile sheet | `components/landing/site-header/` |
| `nav/logo-moment.tsx` | One-time logo reveal on first scroll; wraps the real (new) logo | `components/landing/site-header/` |
| `motion/camera.tsx` | Camera zoom to the action and back (03-MOTION.md 4.13) | `components/landing/motion/` |
| `motion/panel.tsx` | Panel background: color, optional painterly image, light pools, grain | `components/landing/motion/` |

Notes:
- `site-header.tsx` uses plain `<a>`. Swap to `next/link`.
- The Help and Status URLs in `NAV` are placeholders. Replace them with real ones or remove the items.
- Example markup uses Tailwind classes that map to the app's tokens (`text-ink`, `bg-panel`, `border-border`, `text-rejected`, `bg-rejected-tint`, and so on). If a class doesn't exist in the app's `@theme`, use the app's component instead of adding a token.
- Mockups are client components. Import them with `next/dynamic` only if the bundle budget in 07-QA.md requires it. Server-rendering their final state is preferred, so keep `ssr: true`.

How a mockup is built, in six steps:
1. Add its cue script to `scripts.ts`, copied from the spec table.
2. `const { ref, has } = useCueTimeline(cues)`.
3. Wrap it in `MockupFrame` with a fixed width, height and descriptive label.
4. Layer it: `MockupFrame > Panel > Camera > AppWindow + ScriptedPointer`. Mark the zoom target with `data-camera-target` and the click target with `data-pointer-target`.
5. Render only from `has(...)`: `stepState(has("x.run"), has("x.done"))`, `<Reveal show={has("y")}>`, the pointer's `target`, `pressed` and `leaving`.
6. Never use `setTimeout` for choreography inside a component. All timing lives in the script.
