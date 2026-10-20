# ADDENDUM 02 TO BRIEF.md

Save this file as warg-dashboard-references/ADDENDUM-02.md. It is part of the spec. Where it conflicts with BRIEF.md or ADDENDUM-01.md, this addendum wins. Same design system, same rules, same review process.

Work through the parts in order: A, then B, then C. After each numbered group, run build and lint, screenshot the affected screens at 1440x900 and 390x844 in light and dark, compare against the Unify references, and show me before moving on. Record every decision in DECISIONS.md.

Rules from BRIEF.md still apply everywhere: no em dashes, en dashes, or middle dots; no pulsing or looping animation (one approved exception in A6); no gradients except person avatars; tokens only, no raw hex in components; sentence case; no emoji.

## PART A. TRUST AND QUALITY FIXES

### A1. Honest numbers

1. Generate complete mock records: all 1,280 money actions for October with realistic variety in amounts, systems, customers, and dates; at least 3,000 checked customer actions; and commitments with varied types (replacement, refund timing, callback, credit, delivery window, account fix), dates spread across the month, and real linked decisions.
2. Every metric on every screen is computed from these records. Nothing is typed in by hand.
3. Add a script, run as part of the build, that fails if any headline number differs from the count or sum of the records it describes.
4. Money audit table: group by status (Exceptions, Pending, Explained, Matched). A pending item never appears in Matched. Exception counts exclude explained items everywhere, including the banner and the tab count.
5. Give about 10% of customers rich, varied histories, not only Dana Whitfield.

### A2. Consistency

6. Rename customer checks to neutral names, so the result reads naturally: Promise follow-through, Required terms, Forbidden statements, Human handoff, Repeat contact, Fair treatment.
7. One money format rule: exact amounts always show cents. Rounded summary totals use a short form like $412.9K with a tooltip showing the exact amount. Never mix both styles in one view.
8. Replace every native date input with one date and range picker built in the design system. Use it in Delegation, the Audits custom range, and anywhere else a date is chosen.
9. Decisions: replace "None" and "None yet" with empty cells or a single muted dash in ink-tertiary. Keep the drawer title on one line; move Export record into the menu if needed.

### A3. Approvals layout

10. Queue items never truncate the amount. Show it right-aligned on the first line or as the start of the second line.
11. Reorder the review card: the action, why it is here, what happens if approved, then details, reasoning, and evidence. A person must be able to decide from the first screen at 1440x900 without scrolling.
12. Add queue context markers: Over limit by an amount, New customer, Times out soon.

### A4. First launch

13. Show the welcome tour first. Open guided setup only after the tour ends or is skipped. Never both at once.

### A5. Phone layout

14. Approvals: the queue fills the full width. Tapping an item opens a full-screen review card with a fixed decision bar at the bottom and a back control.
15. Below 768px, header actions collapse into a menu button. Tabs scroll horizontally with a fade on the clipped edge.
16. Metric cards stack in one column and never truncate their labels.

### A6. Onboarding feature carousel

Where it goes:

- Replace the right panel on sign up, sign in, and verify code with a feature carousel.
- Keep the existing live workspace preview on the profile, first agent, and team steps. Do not change those.
- Keep the panel frame as today: right half of the screen, inset, 16px radius.

Six slides, in this order. Each has its own background, a headline, one supporting line, and a product mockup.

1. Approvals. Headline: "Decide in two keys." Line: "Every action that needs a person, with the agent's case and the policy that held it." Mockup: a review card for "Refund $2,000.00 to Grace Liu" with the floating decision bar and key caps, plus an "Approved" toast overlapping the card's lower right corner.
2. Customers. Headline: "One story per customer." Line: "Every agent, every vendor, every promise and payment, in one timeline." Mockup: a cropped customer timeline for Dana Whitfield with events from Decagon and Sierra, each with its thin vendor color rule, and the overdue promise banner above it.
3. Audits. Headline: "Close the month with proof." Line: "Money and customer checks run on their own. You review the exceptions." Mockup: the Audits metric strip, one exception row ("Refund executed twice, $2,370.18"), and a signed-off block with avatar, name, and time.
4. Learning. Headline: "Approve less every week." Line: "Warg learns from your decisions and suggests safer, higher limits with the evidence." Mockup: the weekly autonomy line chart rising, with one marker where a limit was raised, and the limit suggestion banner below it.
5. Policies. Headline: "Rules in plain English." Line: "Write the policy as a sentence. See its effect on last month before you publish." Mockup: the policy sentence card, three flow nodes, and an impact preview line ("Would have decided 212 actions automatically").
6. Slack. Headline: "Approve from where you work." Line: "Decide from Slack or email. Every decision lands on the record." Mockup: a chat-style approval message with the agent avatar, the action, Approve and Reject buttons, and a reason field, using the Slack logo from public/logos. Show "Maya Chen approved it" as a reply underneath.

Backgrounds, added as theme tokens in globals.css:

- Slide 1, Approvals: deep petrol #16454F, light text
- Slide 2, Customers: warm stone #E7E2D9, dark text
- Slide 3, Audits: ink #1C1B19, light text
- Slide 4, Learning: sage #59684F, light text
- Slide 5, Policies: mist #DCE4E3, dark text
- Slide 6, Slack: clay #7C4F3E, light text

Rules:

- Solid color plus one shared grain texture at 4% opacity (public/onboarding/grain.png, tiled). No gradients.
- Optional photo per slide: if public/onboarding/slide-1.jpg (through slide-6.jpg) exists, show it full bleed under a 55% overlay of that slide's color. If not, the solid color shows. Build both paths.
- Headline and line text pass WCAG AA on every background. Check each one.
- Mockups always render in light mode with their normal surfaces, in both app themes.

Layout of each slide:

- Headline top left in Newsreader, 34/40, max 2 lines, 48px from the panel's top and left edges.
- Supporting line under it, 16/24, max width 420px, at 80% opacity of the headline color.
- Mockup in the lower two thirds, built as real React components from the app's own components and mock data, never images. Compose 1 or 2 overlapping cards offset like a product shot. Let the main card bleed off the right and bottom edges of the panel, as Unify's auth screen does. Cards get the dialog shadow.
- Bottom left: slide indicators. Bottom right: previous and next buttons.
- Remove the "Works with the agents you already run" logo row. Vendor logos now appear inside slides 2 and 6.

Indicators and controls:

- Six segments, 24px by 3px, 6px apart. Active is solid; others at 30% opacity. The active slide's name follows in 13px.
- Previous and next: 32px circular outline buttons with chevrons, colored for the slide.
- Segments are clickable. Left and right arrows move slides when the carousel has focus. Swipe works on touch.

Motion, the one approved exception to the no-automatic-motion rule:

- Auto-advance every 7 seconds.
- Pause on hover, on keyboard focus inside the carousel, and while the user types in the form. Resume 3 seconds after they stop.
- A small pause and play button next to the indicators.
- Transition: crossfade the background and fade the mockup, 400ms ease-out, with the mockup rising 8px as it enters. No sliding track, no bounce, no filling progress bar.
- Under prefers-reduced-motion: no auto-advance and an instant switch.
- Always start on slide 1 when the page loads.

Accessibility:

- role="region", aria-roledescription="carousel", aria-label="Warg features".
- Each slide: role="group", aria-roledescription="slide", aria-label like "1 of 6, Approvals".
- Hidden slides are inert. Mockups are aria-hidden; the headline and line carry the meaning.

Responsive:

- 1280px and above: as specified.
- 1024px to 1279px: headline 28/34, mockups scaled to 85%.
- Below 1024px: hide the carousel, form full width.

Build:

- components/auth/feature-carousel.tsx, with slide mockups in components/auth/slides/.
- Reuse the real ReviewCard, timeline, metric cards, banner, and chart components with a "preview" prop that turns off interaction.
- Slide mock data in lib/mock/onboarding-slides.ts.

## PART B. PRODUCT UPGRADES

### B1. Approvals

17. Similar past decisions: the 3 to 5 most similar past cases with how they were decided, by whom, and the outcome, plus one summary line ("You approved 18 refunds like this. None had a bad outcome.").
18. Ask the agent: a fourth decision that sends a question back to the agent and parks the item until it replies, shown with a "Waiting for agent" status.
19. Escalation path under the times-out value: "If no one decides by 2:50 PM, this goes to Priya Raman."
20. Approve similar: a bulk suggestion ("4 more refunds under $900.00 from long-term customers. Approve all 4?") with a confirm dialog listing them.
21. Change options show their concrete effect: "Refund $500.00 now and $1,500.00 as store credit. Your cash outflow drops 75%."

### B2. Prove the learning loop

22. Agent page: weekly autonomy line chart with markers where limits changed.
23. Model change protection: when an agent's model version changes, show a marker on the chart, a banner ("Model changed Oct 2. Refund amounts up 38% since. Limits tightened until 50 clean decisions."), and the automatic recovery.
24. Time saved this week, computed from actions decided by policy, on the Approvals header and each agent page.
25. Agent list: a weekly trend line column and a clickable waiting count.

### B3. Policies, customers, decisions

26. Policy editor left pane: impact preview on the last 30 days of decisions, a test box that shows which rule fires for a chosen or described action and why, and inline warnings for overlapping or unreachable rules.
27. Customer page: a net money card with refunds, credits, and goodwill as sub-cards; an Open items panel above the timeline with action buttons; a plain one-paragraph summary written from the record; and a thin vendor color rule on each timeline event.
28. Decisions: a summary strip for the current filter (count, money moved, share decided by policy, median time to decide) and a "Decided in" column.

### B4. Audits

29. Auditor link: read-only, time-limited access to one period for an external auditor, with every view logged and shown to admins.
30. Evidence pack per exception: one PDF with the decision, approval chain, policy version, system record, and resolution note.
31. Two-person sign-off: one person prepares, a different person signs. Show both on the report.
32. Control mapping: each check shows the internal control it satisfies, editable in Settings.

### B5. Platform

33. Notifications inbox: a real list of what needs you, each item clickable, with mark as read.
34. Pause all and incident mode: one control in the workspace menu pauses every agent or one action type. A banner appears on every screen, waiting actions are held, and resuming asks for a reason. Both pause and resume land on the record.
35. Integration health page: per connection, status, last event received, events today, and errors with a plain explanation.
36. Slack approval card preview inside notification settings and on each approval.
37. Sign-in carousel replaces the old tagline (see A6).
38. Demo mode: a hidden menu (Shift+D three times) that resets all data and replays a three-minute scripted story: a waiting refund, a decision, the customer page, an audit exception resolved, a limit raised.

## PART C. MISSING PIECES A REAL CUSTOMER WILL ASK FOR

### C1. Shadow mode

39. A workspace setting and agent setting: "Watch only". In this mode Warg records what it would have decided for every action but lets everything through. A Shadow report page shows, for a chosen period: actions it would have decided automatically, actions it would have sent to people, actions it would have blocked, money it would have held, and the estimated approver time saved. This is how every new customer starts, and the report is the sales proof. Add a "Watching only" chip on agents in this mode.

### C2. Approval authority

40. An approval authority table in Settings, Workspace: for each role or person, the maximum amount and the action types they can approve. Routing in Approvals respects it: an item above someone's authority shows "Needs someone with authority over $5,000.00" and routes up the chain. Show the authority check in the decision record timeline.

### C3. Admin activity log

41. Settings, Workspace, Activity: every change people make to Warg itself, recorded like decisions: policy published, limit changed, agent paused or connected, member invited or role changed, delegation set, auditor link created. Who, when, what changed (before and after), and from where. Filterable and exportable. Auditors will ask for this first.

### C4. A brand new workspace

42. Today every screen assumes Fieldstone's data. Build the empty state of every page for a new company with one connected agent and no history: Approvals, Decisions, Customers, Agents, Policies, Audits. Each says what will appear and links to the step that makes it appear. Add a toggle in demo mode to switch between Fieldstone and a new empty workspace.

### C5. Test an agent safely

43. On each agent page, a "Send a test action" button that opens a sheet where an admin builds a sample action (type, amount, customer) and sees exactly what Warg would do and why, without anything reaching a real system. The result is labeled "Test" in the record and excluded from audits and metrics.

### C6. Value report

44. A one-page value report, exportable as PDF from Settings, General: actions handled, share decided automatically, approver hours saved, money matched, exceptions caught, promises kept, for the last month and since joining. Built for the buyer to forward to their CFO.

When all parts are done, show me the full set of screenshots, the passing number check from A1, and a list of anything you could not complete.
