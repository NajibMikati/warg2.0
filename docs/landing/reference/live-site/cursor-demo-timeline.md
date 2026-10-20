# How Cursor's product demos actually run (DOM recording)

I watched every DOM change inside `<main>` on cursor.com for 9 seconds with a MutationObserver. Times are milliseconds from the start of the recording. This shows the real rhythm of their scripted demos. The demos are live HTML, not video.

## Raw sequence (condensed, several demos run at once)

```
   21  status glyph "⬢"            ┐
  259  status glyph "⬡"            │ the "working" indicator is a text glyph that swaps
  499  "⬢"   739 "⬡"   980 "⬢" ... ┘ filled/hollow hexagon every ~240ms (a blink, not a rotation)

  378  step "Read" turns ink, its target turns secondary; "1s" duration appears
  379  new step added: "⬡ Planning"
 1082  "Planning" becomes "Planned", "2s" appears next to it
 1082  new step added: "⬢ Reading 2 files, 1 directory"
 2085  "Read" completes, "1s"; a Question card is added ("What data should the mission control display?")
 2788  ">" selection cursor appears on option 1
 3290  ">" moves to the next option (≈500ms per move)
 3793  "[ ]" becomes "[x]"  (checkbox ticked)
 4397  new step "⬢ Analyzing scope"
 5101  "Analyzing" becomes "Analyzed", "2s"; new step "⬡ Spawning 3 agents"
 5904  "Started" · "2 files edited"
 6107  sub-agent row "Health · Planning"        ┐
 6309  sub-agent row "Deployments · Planning"   │ rows added 200ms apart
 6507  sub-agent row "Incidents · Planning"     ┘
 6708  "Building health metrics panel"          ┐
 6908  "Creating deployment tracker"            │ their status text updates 200ms apart
 7108  "Building incident feed"                 ┘
 8409  "Move to cloud agent" hint appears
 8456  typing starts: "l" "le" "let" "let'" "let's" ... one character every ≈44ms

 Model picker card (separate demo, "Stay on the frontier"):
 1968  Composer 2.5 selected ✓
 3980  Auto ✓
 5994  Grok 4.7 ✓
 7995  GPT-5.6 Sol ✓          one change every 2000ms, the check moves with the selection
```

## The rules this reveals

| Behavior | Measured value |
|---|---|
| Step cadence | a new step about every 700ms (378, 1082, 2085...) with uneven gaps so it feels real |
| Running state | present participle ("Planning", "Analyzing", "Reading 2 files") + blinking glyph or shimmer text |
| Done state | past tense ("Planned", "Analyzed") + duration chip ("2s") in tertiary color; verb ink, object secondary |
| Status change and next step | happen in the same frame. No gap, no transition between them |
| Lists of parallel items | added 200ms apart, then each one's status updates 200ms apart |
| Option selection | a ">" marker moves about every 500ms, then a checkbox ticks |
| Typing | about 44ms per character, constant |
| Cycling demos | one change every 2000ms |
| Diff counts | "+52" in green #1f8a65, "-0" in red #cf2d56, mono |

Use these numbers as defaults for every Warg mockup. See `03-MOTION.md`.
