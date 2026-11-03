# 05. Page spec: the Warg landing page

Route: `/` (marketing). The app moves under its existing routes; signed-in users who visit `/` still see the landing page with "Open Warg" replacing "Run free audit" in the header.

The page follows Cursor's structure exactly (see `01-CURSOR-TEARDOWN.md`) with Warg's product in every window. All copy is final unless marked; it is collected for editing in `06-COPY.md`. Cue scripts below are mirrored as typed data in `code/scripts/`.

Mock data matches the app: company Fieldstone, signed-in reviewer Priya Raman (Head of Support Operations), support lead Marcus Chen, customer Dana Whitfield. Agents: Support agent (Decagon), Phone agent (Sierra), Chat agent (Intercom Fin), Returns agent (built in-house). Use the same names, amounts and IDs everywhere so the page tells one consistent story.

---

## Page order

| # | Section | Panel color | Mockup |
|---|---|---|---|
| 0 | Header | | `02-NAVBAR.md` |
| 1 | Hero | petrol | Approvals, looping 3 scenarios, scripted pointer |
| 2 | Integrations row | | static tiles |
| 3 | Feature 1: Approvals that learn | stone | limit suggestion accepted, policy updated |
| 4 | Feature 2: Every agent, one place | mist | agents join, live action feed |
| 5 | Feature 3: Money that matches | sage | reconciliation, duplicate refund caught |
| 6 | Feature 4: Every customer, every promise | clay | customer timeline, overdue promise routed |
| 7 | Feature 5: In Slack and in your code | ink | Slack approval plus SDK call |
| 8 | Feature 6: Audits that write themselves | stone | monthly report assembled and signed |
| 9 | Pause headline | | none |
| 10 | Testimonials | | hidden until real quotes exist |
| 11 | Built for how you buy | | three cards with small live visuals |
| 12 | Team | | photo slot |
| 13 | Recent highlights | | hidden until real posts exist |
| 14 | Final CTA | | none |
| 15 | Footer | | none |

---

## 1. Hero

Layout (desktop): `.landing-container`, padding 112px top, 64px bottom.
- H1, `.type-hero`, max-width 640px, two lines: **"Warg is the control layer for every AI agent your company runs."**
- 24px below: two `.pill--lg` buttons, 8px gap: filled **"Run a free audit"** → `/sign-up?source=hero`, soft **"Book a demo →"** → `/demo`.
- 48px below: the hero panel, full container width, height 640px at 1440, radius 8px, bg `--panel-petrol` with grain.
- Inside: the Warg app window, 1080x600, radius 12px, positioned 64px from the left and 56px from the top, so it bleeds off the panel's bottom edge by a few pixels like Cursor's. Title bar 32px with three neutral dots (not red/yellow/green; use `--border-strong`) and the label "Warg" centered in 12px secondary.
- Window content: the real app shell at 100% scale: left sidebar (Approvals 12, Decisions, Customers, Agents, Audits, Policies; Fieldstone workspace switcher at top; Priya's avatar at bottom), the Approvals queue (360px), and the decision detail.
- Mobile: no scaling. The window keeps its desktop size inside a 420px tall panel and is translated so the decision detail is visible; the rest is cropped by the panel. One button only: "Run a free audit".

### Hero script (loops; hold 2500ms on each final state, then view-swap to the next scenario)

**Scenario A: a person approves** (Support agent on Decagon wants to refund $240.00)

| at (ms) | cue | what happens |
|---|---|---|
| 0 | `a.arrive` | New row slides into the top of the queue (row enter, 200ms): "Refund $240.00 · Dana Whitfield · Support agent". Queue count 11 → 12 (number flow). Row is selected (view swap: detail shows this case). |
| 300 | `a.check1.run` | Detail trace: `Checking refund policy` (shimmer, spinner) |
| 1000 | `a.check1.done` | → `Checked` `refund policy` · Over the $150 auto-approve limit · `0.3s`; next line `Matching order in Shopify` running |
| 1700 | `a.check2.done` | → `Matched` `order #FS-20418` · delivered Oct 12 · `0.6s`; next `Checking Stripe for prior refunds` running |
| 2300 | `a.check3.done` | → `Checked` `Stripe` · no prior refunds · `0.4s`; next `Reading customer history` running |
| 2900 | `a.check4.done` | → `Read` `customer history` · 6 orders, 0 disputes · `0.5s` |
| 3100 | `a.decision` | Reveal group: decision card "Needs your approval" with summary "Within policy except the amount. First refund for this customer." and buttons Approve (primary), Change, Deny. Approve fades in 80ms after the card. |
| 3500 | `a.pointer.move` | Pointer (with "Priya" tag) enters from bottom-right and travels to Approve |
| 4300 | `a.pointer.click` | Click. Approve shows pressed state |
| 4480 | `a.approved` | Badge Waiting → Approved. Card collapses to the record line "Approved by Priya Raman · 2:41 PM". Queue count 12 → 11. The row in the queue shows a small check. |
| 5000 | `a.suggest` | Reveal group under the record: suggestion card "You approved 38 of 38 refunds like this. Raise the auto-approve limit to $300 for delivered orders?" with a quiet "Review" button. |
| 5400 | `a.pointer.leave` | Pointer drifts 40px down-right and fades |
| 7900 | hold ends | view swap to Scenario B |

**Scenario B: Warg approves on its own** (Phone agent on Sierra offers $60.00 store credit)

| at | cue | what happens |
|---|---|---|
| 0 | `b.arrive` | New row "Store credit $60.00 · Omar Haddad · Phone agent", selected |
| 300 | `b.check1.run` | `Checking store credit policy` |
| 900 | `b.check1.done` | → `Checked` `store credit policy` · under $75 · `0.2s`; next `Checking customer's credit this month` |
| 1500 | `b.check2.done` | → `Checked` `credit this month` · $0 of $150 used · `0.3s` |
| 1700 | `b.decision` | Reveal: "Approved automatically" (approved badge) · Policy `credit-under-75` · "No one needed. Recorded." Queue count unchanged (it never needed a person). No pointer in this scenario. |
| 4200 | hold ends | view swap to Scenario C |

**Scenario C: Warg blocks a mistake** (Returns agent, built in-house, tries to refund $1,200.00)

| at | cue | what happens |
|---|---|---|
| 0 | `c.arrive` | New row "Refund $1,200.00 · Lena Park · Returns agent", selected |
| 300 | `c.check1.run` | `Checking Stripe for prior refunds` |
| 1100 | `c.check1.done` | → `Found` `a refund of $1,200.00 on Oct 3` · re_3Q8xK2 · `0.4s` (the object turns `--rejected-ink`) |
| 1300 | `c.decision` | Reveal: "Blocked: this order was already refunded" (rejected badge) · "The agent was told why. The customer was not charged twice." · secondary link "View the Oct 3 refund" |
| 3800 | hold ends | view swap to Scenario A (loop) |

Accessibility label for the whole hero mockup: "Warg reviewing three AI agent actions: a $240 refund approved by a reviewer, a $60 store credit approved automatically, and a duplicate $1,200 refund blocked."

---

## 2. Integrations row

- Label (14px, secondary, centered): **"Works with the agents and systems you already run"**
- 8 equal tiles in a row (4x2 under 900px), 100px tall at desktop, bg `--landing-tile`, radius 8px, 10px gap. Each tile shows one integration, monochrome at 80% opacity, hover 100%:
  Decagon, Sierra, Intercom, Zendesk, Salesforce, Stripe, Shopify, Slack.
- Use `simple-icons` where the brand exists (Stripe, Shopify, Slack, Zendesk, Intercom). For brands without an icon (Decagon, Sierra) or where the icon is unavailable, set the name as a wordmark in 18px Inter weight 500 tracking -0.01em. Never invent a logo.
- These are integrations, not customers. Never label them as customers. When real design partners agree, add a separate customer logo row with the label "Trusted by support and finance teams at".
- Static. No marquee. (Optional later: the flip variant from Cursor, 600ms rotateX, to rotate through more integrations in place.)

---

## Feature block layout (used by sections 3 to 8)

- Grid `4fr 9fr`, 48px gap, aligned to the top of the panel. Odd blocks: text left, panel right. Even blocks: panel left, text right.
- Text column, starting 24px from the panel's top: title (`.type-feature`, `--ink`) then description (`.type-feature`, `--ink-secondary`) as one paragraph block, then 16px gap, then the learn link (`.learn-link`) "Learn about X →". The whole text column is one link to the feature page.
- Panel: 680px tall at 1440 wide, radius 8px, its color plus grain, holds one app window (radius 12px) with the panel's window shadow. The window is offset so that it bleeds off the edge farthest from the text, like Cursor's.
- Under 900px: stack text above panel; panel 460px tall; window keeps desktop size and is cropped, translated to show its focus area (named per section below).
- Each block's mockup uses `useCueTimeline` with `trigger: "in-view"`, plays once.

---

## 3. Feature 1: Approvals that learn (stone)

Text:
- **Approvals that learn.**
- Warg sends each risky action to the right person with the whole case, then learns which ones are safe to let through.
- Learn about approvals →

Window: the Approvals detail for a "Refund policy: delivered orders" summary view. Left: a compact list of the last 38 approvals of this kind, all green checks, amounts $160 to $290. Right: the suggestion card from the hero, larger. Focus area on mobile: right column.

| at | cue | what happens |
|---|---|---|
| 0 | `arrive` | List visible with 38 approved rows (static). Right: suggestion card "Raise the auto-approve limit to $300 for delivered orders?" with evidence: "38 of 38 approved by people · median review 6 minutes · 0 reversed". Buttons: "Raise to $300" (primary), "Not now". |
| 900 | `pointer.move` | Pointer travels to "Raise to $300" |
| 1700 | `pointer.click` | Click |
| 1880 | `policy.diff` | Reveal group: policy diff "refund-limit · delivered orders" with a struck old line `auto-approve up to $150` and a new line `auto-approve up to $300`, "Effective now · Changed by Priya Raman". The limit chip in the header number-flows 150 → 300. |
| 2600 | `impact` | Under the diff, one line appears (fade 200ms): "About 140 fewer approvals a month for your team." |
| 3000 | `pointer.leave` | Pointer leaves |

---

## 4. Feature 2: Every agent, one place (mist)

Text:
- **Every agent, one place.**
- Decagon, Sierra, Intercom Fin and the agents you build yourself report to one place and follow one set of rules.
- Learn about agents →

Window: Agents page. Left 55%: agents table (Agent, Vendor, Actions this week, Needs a person). Right 45%: "Live actions" feed. Focus area on mobile: the feed.

| at | cue | what happens |
|---|---|---|
| 0 | `row1` | Agent row enters sideways (translateX(-10px), 450ms, `--ease-reveal`): Support agent · Decagon · 1,284 · 3% |
| 200 | `row2` | Phone agent · Sierra · 312 · 5% |
| 400 | `row3` | Chat agent · Intercom Fin · 2,031 · 1% |
| 600 | `row4` | Returns agent · Built in-house · 96 · 12% |
| 1100 | `feed1` | Feed row enters (2px rise): "Refund $32.00 · Chat agent · Approved automatically" |
| 1800 | `feed2` | "Address change · Support agent · Approved automatically" |
| 2500 | `feed3` | "Store credit $25.00 · Phone agent · Approved automatically" |
| 3200 | `feed4` | "Credit $500.00 · Support agent · Sent to Priya" with a waiting badge and a running spinner |
| 3900 | `feed5` | "Refund $18.40 · Returns agent · Approved automatically" |

Rows keep their final state. No loop.

---

## 5. Feature 3: Money that matches (sage)

Text:
- **Money that matches.**
- Every refund and credit your agents issue is matched against Stripe, Shopify and your bank, so a mistake shows up the same day, not at month end.
- Learn about money audits →

Window: Audits › Money. A table: Agent action | Amount | Stripe | Status. Header line: "Matching October refunds". Focus area on mobile: the table's right half plus the alert card.

| at | cue | what happens |
|---|---|---|
| 0 | `start` | Header status `Matching October refunds` (shimmer). 6 rows visible with Status `Matching` (shimmer, tertiary). |
| 600 | `r1` | Row 1 Status → `Matched` (verb ink) and amount in approved green: Refund · Chat agent · $32.00 · re_3Q7aL1 |
| 800 | `r2` | Row 2 matched · Store credit · Phone agent · $60.00 · Shopify gift card |
| 1000 | `r3` | Row 3 matched · Refund · Support agent · $240.00 · re_3Q8b2P |
| 1200 | `r4` | Row 4 → `Refunded twice` in rejected red: Refund · Returns agent · $84.00 · re_3Q8x and re_3Q9a |
| 1400 | `r5` | Row 5 matched · Refund · Chat agent · $18.40 · re_3Q9cD4 |
| 1600 | `r6` | Row 6 matched · Credit · Support agent · $500.00 · Stripe balance |
| 1800 | `done` | Header → `Matched` `1,280 money actions` · `1 needs attention` |
| 2200 | `alert` | Reveal group pinned below the table: "$84.00 was refunded twice to Dana Whitfield. Stripe re_3Q8x and re_3Q9a, 4 minutes apart, both from the Returns agent." Button: "Open case" (primary), link "Why this happened". |

---

## 6. Feature 4: Every customer, every promise (clay)

Text:
- **Every customer, every promise.**
- One history for each customer across every agent and channel, with every promise tracked until it is kept.
- Learn about customers →

Window: Customers › Dana Whitfield. Left 60%: timeline. Right 40%: "Promises" ledger. Focus area on mobile: the promises ledger.

| at | cue | what happens |
|---|---|---|
| 0 | `t1` | Timeline event enters: Oct 12 · Chat · Intercom Fin · "Asked where her order was" |
| 200 | `t2` | Oct 13 · Phone · Sierra · "Promised the replacement ships by Friday" (the promise text in ink, underlined dotted, linked to the ledger) |
| 400 | `t3` | Oct 14 · Email · Decagon · "Confirmed the replacement order #FS-20511" |
| 600 | `t4` | Oct 18 · Chat · Intercom Fin · "Asked again where the replacement was" |
| 1200 | `ledger` | Ledger row visible: "Replacement ships by Friday, Oct 17 · Made by Phone agent · Status: Due" (waiting badge) |
| 2000 | `overdue` | Status badge Due → Overdue (rejected colors, 140ms). A step line appears under it: `Checking Shopify for shipment` (shimmer) |
| 2700 | `checked` | → `Checked` `Shopify` · not shipped · `0.5s` |
| 3100 | `routed` | Reveal: "Sent to Marcus Chen, Support lead, with the full history. Dana will get an update today." |

---

## 7. Feature 5: In Slack and in your code (ink)

Text:
- **In Slack and in your code.**
- Approve from Slack in one click. Add one call before any action your own agents take.
- Learn about the Slack app and API →
- Below the link, 24px gap, a copyable command line like Cursor's install line: a 40px tall row, bg `--landing-tile`, radius 8px, mono 13px `npm install @trywarg/sdk` and a copy button (icon only, 28px). Clicking copies and swaps the icon to a check for 1.2s.

Window: a Slack-style window (light theme, generic; do not copy Slack's exact UI or logo inside the window; label it "#support-approvals") and, overlapping its lower right like Cursor's CLI window, a terminal window "returns-agent". Focus area on mobile: the Slack message.

| at | cue | what happens |
|---|---|---|
| 0 | `msg` | Slack message from "Warg" (the Warg logo as avatar): "Refund **$620.00** for Dana Whitfield needs approval. Over the $300 limit. Order #FS-20511 arrived damaged, 2 photos attached." Buttons: Approve, Change, Deny. |
| 800 | `pointer.move` | Pointer travels to Approve |
| 1600 | `pointer.click` | Click |
| 1780 | `approved` | Message buttons replaced by "✓ Approved by Priya Raman" (same frame); a thread reply count "1 reply" appears |
| 2300 | `pointer.leave` | Pointer leaves |
| 2600 | `type` | Terminal: prompt `$` then typing at 44ms per character: `await warg.check({ agent: "returns", action: "refund", amount: 620_00 })` |
| ~5500 | `result` | After typing ends plus 250ms, the response prints line by line, 80ms apart (each line `streaming-word-fade`: opacity .4 → 1, 80ms): `{ outcome: "send_to_person",` `  policy: "refund-limit-v3",` `  reason: "Over the $300 limit",` `  decision_id: "dec_8KfQ2" }` |

The typing start cue is set from the Slack sequence; the result cue is computed as `type.at + 350 + chars * 44 + 250` in the script file.

---

## 8. Feature 6: Audits that write themselves (stone)

Text:
- **Audits that write themselves.**
- Every month Warg assembles a signed report of every action, check and decision, ready for finance and your auditors.
- Learn about audits →

Window: Audits › Reports › October 2026. A document-like page inside the app with section headings. Focus area on mobile: the sign-off block.

| at | cue | what happens |
|---|---|---|
| 0 | `head` | Title "October 2026 report · Fieldstone", status `Assembling` (shimmer) |
| 500 | `s1` | Section reveal: "Money" · `Matched` `1,280 money actions` · `1` duplicate found and recovered |
| 1100 | `s2` | "Customers" · `Checked` `6,900 customer actions` · `12` promises tracked, `1` overdue, resolved Oct 18 |
| 1700 | `s3` | "Decisions" · `412` sent to a person · median review `6 min` · `0` reversed |
| 2300 | `s4` | "Changes" · `2` policy changes · both approved by Priya Raman |
| 2700 | `ready` | Status → "Ready to sign". Sign-off block appears: "Reviewed by" with an empty signature line and a "Sign off" button |
| 3300 | `pointer.move` | Pointer travels to "Sign off" |
| 4100 | `pointer.click` | Click |
| 4280 | `signed` | Signature line fills: "Signed by Priya Raman, Head of Support Operations · Nov 1, 2026, 9:02 AM" and a quiet line "Report locked. Any later change creates a new version." Status → "Signed" |
| 4800 | `pointer.leave` | Pointer leaves |

Keep these figures identical to the dashboard's mock data (`lib/mock/customers.ts`: 1,280 money actions, 6,900 customer actions). If the app's numbers change, change them here too. One source of truth: import them from the mock data module rather than retyping.

---

## Camera, pointer and result per mockup

Every mockup has the four layers from `03-MOTION.md` section 8. Camera cues are in `code/scripts/scripts.ts` ("camera.in" / "camera.out"); the tables above list the other cues. Mark targets with `data-camera-target` and `data-pointer-target`.

| Mockup | Panel | Camera zooms to | Pointer clicks | Result moment |
|---|---|---|---|---|
| Hero A | petrol | the decision card (3000 to 4800ms) | Approve, as "Priya" | "Approved by Priya Raman" record line |
| Hero B | petrol | none | none | "Approved automatically" card |
| Hero C | petrol | the "Found a refund of $1,200.00" line (1150 to 2600ms) | none | "Blocked" card |
| 1 Approvals | stone | the suggestion card | Raise to $300, as "Priya" | policy diff card with "Live" chip |
| 2 Agents | mist | none (a list filling in) | none | the "Sent to Priya" feed row uses the result reveal |
| 3 Money | sage | the "Refunded twice" row | none | the duplicate refund alert |
| 4 Customers | clay | the promises ledger | none | "Sent to Marcus Chen" card |
| 5 Slack and API | ink | the Slack message, then the terminal | Approve in Slack, as "Priya" | "Approved by Priya Raman" in Slack, then the API response |
| 6 Audits | stone | the sign-off block | Sign off, as "Priya" | the signature line and "Signed" chip |

## 9. Pause headline

- Centered, `.type-pause`, 96px padding above and 64px below: **"The record for everything your agents do."**
- Nothing else in the section.

## 10. Testimonials (hidden until real)

- Build `TestimonialsGrid`: 3 columns by 2 rows at desktop, 1 column on mobile, tiles bg `--landing-card`, radius 8px, 10px gap, padding 20px, min height 240px. Quote 16px ink at top; bottom row: 32px round photo, name in 14px ink, title and company in 14px secondary.
- Data comes from `content/testimonials.ts`, an empty array today. When the array is empty, the section does not render at all. Never ship placeholder quotes, invented names or stock photos.

## 11. Built for how you buy

- Section title, left aligned, `.type-feature`: **"Built for how you buy"**. 24px below, three equal cards (10px gap), bg `--landing-card`, radius 8px, padding 20px 20px 0, each: title (16px ink), one line (16px secondary), learn link, then a 220px visual area at the bottom (bg `--landing-tile`, radius 6px, inset 0 at the bottom, content clipped).

| Card | Title | Line | Link | Visual (plays once when in view) |
|---|---|---|---|---|
| 1 | Start read-only | Connect Stripe and your helpdesk. Get your first report in ten minutes. | Run a free audit → | A setup checklist: `Connected` `Intercom` (done at 0), `Connecting Stripe` shimmer → `Connected` `Stripe` at 700ms, `Reading 90 days of refunds` shimmer → `Read` `4,212 agent actions` at 1600ms, then a reveal "Your report is ready" with a small Open button at 2000ms |
| 2 | Works with every vendor | One record across Decagon, Sierra, Intercom Fin and your own agents. | See integrations → | A vendor picker (like Cursor's model picker): a small menu listing Decagon, Sierra, Intercom Fin, Zendesk AI, Your own agent (SDK). The selection and its check move to the next item every 2000ms (view swap), cycling while visible |
| 3 | One call from your code | Check any action before your agent takes it. | Read the docs → | A code card: types `warg.check(action)` at 44ms per character, then prints `→ send_to_person` in petrol after 250ms |

## 12. Team

- Wide photo slot, full container width, 520px tall, radius 8px. Until a real team photo exists, render a `--landing-tile` block with no placeholder text visible to visitors (use an HTML comment and a build-time warning).
- Text to the left or below (match Cursor's layout: text left in a 4fr column, photo right in 9fr): **"Warg is built by engineers and economists in New York."** then link **"Join us →"** to `/careers`.

## 13. Recent highlights (hidden until real)

- Build `HighlightsRow`: section title "Recent highlights", four cards (date and category in 13px secondary, title 16px ink, author avatars and read time in 13px secondary), link "View all posts →". Data from `content/posts.ts`; renders nothing while empty.

## 14. Final CTA

- 96px above, 128px below, centered.
- `.type-cta`: **"Run your free audit."**
- 28px below: one `.pill--filled.pill--lg` **"Run free audit"** → `/sign-up?source=footer-cta`, and below it in 14px secondary: "or" + link **"book a demo →"**.

## 15. Footer

- bg `--landing-card`, top padding 48px, bottom 32px, 14px text.
- Columns: Product (Approvals, Agents, Customers, Audits, Policies, Slack app, Developer API, Pricing); Resources (Docs, Changelog, Blog, Security, Status ↗); Company (About, Careers, Contact); Legal (Privacy, Terms, Data processing).
- Column headings 14px secondary; links 14px ink, hover ink at 75%.
- Bottom row: Warg logo and "© 2026 Warg" left; theme switcher (Light, Dark, System as a 3-option segmented control, 28px tall) right.

---

## SEO and metadata

- `<title>`: "Warg · The control layer for your AI agents"
- Description: "Warg approves, checks and records every action your AI agents take, across Decagon, Sierra, Intercom Fin and your own agents. Run a free audit on your own data."
- Open Graph image: the hero panel's final state of Scenario A, 1200x630, rendered statically at build time.
- Because mockups render their final state on the server, every important word is in the HTML.
