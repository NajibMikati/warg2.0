# Warg dashboard: patterns from the references

What I measured in the 51 Unify screens, what each pattern becomes in Warg, and what I take from Arc, Beautiful UI, and Emil Kowalski's skill.

How to read the numbers:
- Every value is in CSS pixels at a 1440px viewport. I measured image pixels and divided by 1.333.
- The screenshots carry a Mobbin footer of about 120 image px. Unify's real viewport ends at image y 1204, which is 903 CSS px.
- When I say "Unify X, Warg Y", the Warg value comes from BRIEF.md and overrides what I measured. When only one number appears, Warg uses the Unify measurement.
- "Maps to" points at BRIEF.md section 7 and the component that will own the pattern.

---

## 0. Patterns that hold across every folder

These hold on every screen, so they are listed once here.

| Pattern | Measured | Warg |
|---|---|---|
| Window background behind the panel | Unify `#F6F4F3` (warm) | `bg-app` `#F3F4F5` |
| Framed panel inset | 6px from the window's right, bottom, and left (top sits under a 46px nav) | 6px on top, right, and bottom. The sidebar sits to its left |
| Panel border | 1px `#E9E7E6`, radius about 8px | 1px `border`, 12px |
| Content side padding | 34px measured (55 image px from the panel edge), within 2px of 32 | 32px |
| Header row | 50px measured on the list pages (178, 107, 214) | 52px, bottom border |
| Toolbar row | 54 to 56px | 56px, bottom border |
| Toolbar controls | 30px measured (40 image px) | 32px |
| Gap between toolbar controls | 8 to 12px | 8px |
| Text weights | Names and titles at 500, everything else at 400. Only the Mobbin footer is heavier | Same. 600 only for the count inside a chip |
| Icon style | Thin outline, about 16px, stroke about 1.5 | lucide 16px, stroke 1.5 |
| Primary action | One black rectangle per area, with white text at 15/400 | Same. In dark mode it is `#ECEDEF` with dark text, as Unify shows in 241 |
| Secondary action | Outline rectangle: 1px border, panel fill, ink text | Outline button with `border-strong` |
| Quiet action | Soft grey fill, no border ("Sort", "Columns", "Enroll ready (0)") | Soft button on `bg-button-soft` |
| Disabled | Soft fill with tertiary text. No opacity fade on the whole button ("Publish" in 208, "Create List" in 183) | Same: `bg-sunken` fill, `ink-tertiary` text |
| Scrim | Only the panel dims. The top nav stays undimmed (111, 153, 206, 212, 275) | The scrim covers the panel only. The sidebar stays readable. Dialogs center on the panel |
| Separators in meta text | Middle dots and pipes ("3 steps", a middle dot, "11 days") | 1px x 14px vertical dividers or commas |
| Links | Underlined in `ink`, with no color change | Underlined ink. The underline turns `accent` on hover |
| Hierarchy at a glance | Only text and the black button are dark. No colored fills except status tints | Same |
| What Unify leaves out | Card shadows, zebra rows, heavy headers, icons on every label, colored section headers, page entrance motion | All of it stays out |

---

## 1. 01-sign-in-and-onboarding

### 279 sign in with a photo background, 281 password step, 286 forgot password, 287 verify code

Layout:
- Left half is 691px wide (922 image px), which is 48% of the window. The right half is a full-bleed photo. BRIEF says two equal halves, so Warg uses 720 and 720.
- A ghost logo sits about 60px from the top, about 128px wide, at roughly 3% contrast.
- The form column is 304px wide (406 image px) and centered in the left half. Its title baseline sits about 280px from the top, a little above center.
- Title: serif at about 36px with tight tracking, centered. Warg uses Newsreader 34/40, tracking -0.02em.
- Title to the first control: 36px measured. BRIEF says 32.
- Large controls are 49px tall (66 image px). Warg uses 48. Radius is about 3px in Unify; Warg uses 6.
- Google button: outline, with the logo at left and the label left-aligned 24px after it. It is not centered. Warg keeps that alignment.
- The "or" divider is 13px text between two 1px lines, with about 20px above and below.
- The primary "Continue" is black and full width at the 48px height. The label is 15/400 and centered.
- Footer line: "Don't have an account? Sign up", 15px, with the link underlined in ink, 24px below the button.
- Password step (281): the email shows as a filled, read-only field with an underlined "Edit" inside it on the right. The password field has an eye toggle on the right. "Forgot password?" sits 16px under the field, underlined.
- Forgot password (286): the title is followed by a two-line centered description in 15px. The field uses a floating label notch ("Email address*") that sits on the border. Warg does not use the notch, because no other field in the product does. It shows a label above instead (see DECISIONS).
- Verify (287): a single 48px "6-digit code" field, Continue, then "Didn't receive a code? Resend", then a separate "Go back" link 32px lower.
- Right half: a product card bleeds off the right edge. It starts 330px from the left of the right half and 138px from the top. Under it are two outline pills with icons, 44px tall, on a dark translucent fill.

Maps to: 7.1 Sign in, forgot password, verify. Components: `AuthLayout`, `AuthCard`, `Input` (size lg), `Button` (size lg), `OtpField`, `FloatingQueueCard`.

States I must add that Unify does not show: an error under the field (Rejected color, 13px, red border), a loading Continue (label stays, a static ring rotates only while in flight), and Resend disabled for 30 seconds with a countdown in tertiary text.

### 13 onboarding form

- The page is on the window background with a faint dot texture. Warg uses `bg-panel` per BRIEF, and the dot texture is dropped because it fades out (a gradient).
- The card is 476px wide (634 image px). Warg uses 480. It has a 1px border and a radius of about 12px. Padding is 30px on the sides and about 44px on top.
- A step indicator sits at top center: the active step is a 14 x 4px pill and the others are 4px dots, in `ink` and `border-strong`. "Log out" in 15px secondary sits at top right inside the card.
- Title: serif at about 33px. Warg uses Newsreader 28/34. Under it, a two-line 15px secondary description.
- Labels are 14/500 ink with 8px under them. Fields are 34px tall (46 image px), and 24px separates field groups.
- The name row is two fields side by side with a 12px gap.
- Continue is full width, black, and 38px tall. Unify appends a chevron to it. Warg drops the chevron because the rules ban arrows on buttons.
- Under the card, 30px below, sits a centered 13px tertiary legal line with underlined links.

Maps to: 7.2 Onboarding form. Components: `OnboardingCard`, `StepDots`, `Field`, `Input`, `Select`.

### 16 guided setup checklist

- This is a second framed panel to the right of the main panel, with a 6px gap. It is 399px wide. BRIEF says 320, and Warg follows BRIEF.
- The top holds a circular badge icon (28px circle, check mark), a centered serif title "Guided Setup", and a centered two-line 15px description. BRIEF puts the title in sans 18/500 and capitalizes it as "Guided setup". BRIEF wins.
- Rows are bordered cards with an 8px gap and 16px padding: an icon and title on one line, a description under it, and a chevron centered vertically on the right.
- A completed row ("Connect a Mailbox") sits at the bottom in tertiary text, with no description and a check in green on the right.
- A collapse button sits at the top right of the panel.
- The bottom of the panel has a dotted texture that fades out. Warg drops it, because gradients are banned.

Maps to: 7.2 Setup checklist inside Approvals. Components: `SetupChecklist`, `ChecklistRow`.

---

## 2. 02-approvals (master)

### 48 queue with detail (master reference)

Unify fits its queue inside a 728px detail pane next to a chat column. Warg has no chat, so the queue and canvas fill the whole panel. I keep the proportions inside the pane and widen them to the panel.

Regions at 1440:

| Region | Unify | Warg (panel is 1440 - 232 - 6 = 1202px wide) |
|---|---|---|
| Detail top bar | 46px: send icon, serif title, meta "1 step, 1 day", then actions at right | Panel header row, 52px: "Approvals", divider, "9 waiting", and the segmented control at right |
| Queue column | 256px wide, on `bg-panel` with a 1px inner border, inset 8px inside the pane | 320px wide, flush to the panel, with a right border |
| Queue subheader | 44px: "Enrollment queue" 15/500, then a neutral count chip 22 x 20px | Same: "Queue" plus the chip |
| Queue item | 57px tall, 32px avatar at x 18, text at x 58, circle at the right edge with 16px padding | 56px, same layout |
| Item line 1 | Name, 15/400 ink | Summary, 15/400 ink, truncated |
| Item line 2 | Title, 14/400 secondary | "Support agent, 14 min", 14 secondary |
| Selection circle | 20px empty circle, 1.5px `border-strong` | Same |
| Selected item | An inset card 8px from each side: 1px `border-strong`, about 6px radius, with a very faint cool tint (`#F4F7FC`) | Inset card: `bg-panel` fill, `border-strong`, 8px radius. Warg skips the tint because the neutral selected state is clearer |
| Bottom actions | A 16px padded area with a top border. "Mark all as ready" is a 40px outline button with an icon. "Enroll ready (0)" is a 40px soft disabled button. Gap 12px | "Select all within policy" (outline) and "Approve selected (0)" (soft, disabled until there is a selection) |
| Preview canvas | Section background with dots about every 24px | `bg-section`, 1px dots every 20px in `dot-grid` |
| Canvas subheader | 44px: avatar 20px, underlined name 15/500, secondary meta, then at right an icon button and up and down chevrons | Same, with agent data |
| Review card | 364px wide in Unify's narrow pane, 24px from the subheader, 1px border. The top strip has a pale tint | Max 640px, centered, 24px top margin, 8px radius |
| Card top strip | 36px tall: an icon in a 28px tinted square outside the card at left, "Step 1" 15/500, then "Automatic Email" secondary, a divider, "Day 1" | Action icon in a 28px circle, "Refund" 15/500, "Waiting 14 min" secondary |
| Field rows | 35px each with 16px side padding: label secondary 15, value ink 15, a 1px divider between rows | Amount, Customer, Order, Requested, Times out |
| Body | 15/22 paragraphs, 16px padding, about 20px between paragraphs | The agent's reasoning |
| Floating bar | Centered horizontally in the canvas, 24px above its bottom. 367 x 47px full-radius container with a 1px border and soft shadow, 4px inner padding. Holds a 32px round icon button (delete), an outline pill "Enroll now" with key caps for Command and Return, and a black pill "Mark ready" with a key cap "R" | Skip (round icon), Reject (R), Change (E), Approve (A, black) |
| Key caps | 20px rounded squares, 12/500. On the black pill the cap is a lighter dark fill. On outline pills the cap is `bg-sunken` | Same |

Hierarchy: the eye lands on the black pill first, the selected queue card second, and the card's first line third. Nothing else carries weight.

### 59 next item selected

The selection moves to the next row, and the queue count chip drops from 6 to 5. The detail swaps instantly with no transition. Warg does the same: the swap is instant, and keyboard navigation never animates.

### 60 item marked ready

- The empty circle becomes a filled green circle with a white check. It sits in the same place and is the same size.
- The bottom primary becomes a black filled "Enroll ready (1)". The count enables it.
- The floating bar's primary turns into an outline toggle, "Mark not ready", with the same key. One key toggles both ways.

Maps to: the decided state in Warg. After Approve, the circle fills with Approved green (Rejected red for Reject), the bar shows the outcome with "Undo" for 5 seconds, then the next item opens.

### 62 queue after decision (loading)

While the next item's detail loads, the previous card's text fades to tertiary in place. There is no skeleton and no spinner. Warg uses this as its loading state for the review card: show the last known content at `ink-tertiary` and swap when ready. It is calm and does not shimmer.

### 29 clarifying question card

- A bordered card, 664px wide here. The header is 44px: "1 / 4" in secondary, then the question in 15/500, and a collapse icon at right.
- Options are stacked rows with 1px dividers between them. Each has a title (15/500), a description (14 secondary), and a 20px key cap with the number on the right.
- The last option is an "Other" text field with its own key cap (4).
- The footer holds a soft "Previous" on the left, and an outline "Skip" plus a soft "Next" with a Return key cap on the right.

Maps to: the safer options in the Change sheet. "1 Refund $500.00 now and $1,500.00 as store credit", "2 Refund $1,000.00", "3 Other amount" (inline amount field). Number keys 1 to 3 select.

### 111 modal with context banner

- The dialog is 762px wide, with a 50px header (title 15/500 and a close button).
- Directly under the header sits a full-bleed, 42px tinted context strip in amber with an icon and a sentence with an underlined link.
- The body uses labeled fields, and the footer has Cancel at left and the black primary at right.

Maps to: the context strip at the top of the Change sheet ("Above this agent's $500.00 refund limit. Policy: Refunds over limit, version 4."). It also covers the Delegation banner on Approvals and the "Publishing will re-check 3 actions" notice.

---

## 3. 03-decisions

### 178 dense table

- Header row is 50px: "People", a 1px x 18px divider, "9 People".
- Toolbar row is 55px: search 229px wide x 30px with an icon and placeholder "Search...", then soft "Sort: Last Website Activity", then soft "Columns".
- Table header is 30px with 13px secondary labels and a bottom border.
- Rows are 61px for two lines. The avatar is 28px and the name is 15 ink over the email in 15 secondary.
- The first column is 322px wide with a 1px right divider that runs the full height, sticky while scrolling sideways. The other columns sit on the same background.
- Empty values show as a single tertiary hyphen. Warg uses a tertiary "None" or leaves the cell empty, because a bare hyphen reads like a dash.
- No row hover is visible in the screenshot. Warg adds `bg-selected` at 60%.
- The table runs full panel width with no outer border. Rows have a 1px bottom border.

Maps to: 7.4 Decisions table. Components: `DataTable` (TableVirtuoso), `StickyFirstColumn`, `StatusChip`, `AgentAvatar`, `PersonCell`.

### 107 grouped list

- The tabs row is 37px measured. BRIEF says 44. Labels are 15px. The active tab has a 2px ink underline, and the underline spans the label plus 2px.
- The toolbar holds a view select ("Default view", outline, with a table icon and chevron, 152px), then a "Filter" outline button. At right: "Saved" (disabled soft), a vertical divider, a search icon button, a download icon button, and "Display".
- The header row has a checkbox column, then "Task" with a count chip.
- The group row is 31px measured (BRIEF says 36), tinted in its status color, with the label in its status text color and the count in ink.
- Rows are 46px single line with a 20px circular icon tile before the label.

Maps to: Decisions group headers when Group by is on. The tint comes from the status token.

### 159 nested filter menu

- The Filter menu is 212px wide, with 4px padding and 34px items (16px icon, 8px gap, label 15). Items that open a submenu show a chevron at the right.
- The open item has a `bg-selected` fill. The submenu opens flush to the right with a 2px gap, aligned to that item's top.
- The submenu is 236px wide. It starts with a search field (40px, icon and placeholder "Search assignees..."), then "Any assignee" with a check mark, a divider, and then options as checkbox plus avatar plus two lines.
- Once a filter is dirty, the right side of the toolbar shows "Reset" (text button), a black "Save", and a kebab menu where "Saved" was.

Maps to: the Decisions filter menu. Categories: Status, Agent, Vendor, Action type, Decided by, Policy, Amount, Date. Active filters appear as removable pills after the Filter button. The view's dirty state uses Reset and Save.

### 168 group and display menu

- The popover is 304px wide. Its rows are "Group by" (icon, label, and a select 172px wide at right) and "Sort by" (the same), with 1px dividers between sections.
- Under "View" (eye icon) sit property chips that wrap. Active chips are ink-filled with white text, and inactive chips are outline. They are 32px tall, 6px radius, with an 8px gap.

Maps to: the Decisions Display menu. Group by (None, Status, Agent, Decided by), Sort by, and column chips. See DECISIONS for how active chips look.

### 153 save view modal

- The dialog is 504px wide with a 50px header.
- The body has a "View name" label (15/500) over a 40px input, then a 13px secondary helper line, "0 filters applied".
- The footer holds two equal-width 40px buttons: Cancel (outline) and Create view (black), with a 16px gap and 24px padding.

Maps to: Save view in Decisions.

### 166 empty filter results

- Centered in the table body: an 18px check-square icon, then 16px of space, the title "No tasks matching these filters" 15/500, and one line of 15 secondary text. 24px below sits an outline button with an X icon, "Clear filters".
- The header row still shows "Task 0". The search has expanded from an icon into a 229px field with the query and a clear X.

Maps to: Decisions empty results, "No decisions match these filters." with "Clear filters". Also: the search icon expands into a field on click.

### 134 detail drawer

- The drawer slides in from the right, filling the panel's height. Unify's is 785px wide. BRIEF sets 540, so Warg uses 540. The rest of the panel dims under a scrim.
- The top bar is 53px: "Person Details" 15/500 at left, and at right an up chevron, a down chevron, a 24px gap, and a close X. All are 32px icon buttons.
- The identity block has 32px padding: a 46px avatar, the name at 18/500 plus a small brand icon, and the title in 15 secondary under it. At right are outline "Remove", an icon button, and a kebab, all 30px.
- Next comes a meta line: an underlined email with a copy icon, a divider, "+ Add phone number".
- Tabs are 44px with a 2px underline.
- Sections are collapsible: a 44px header with an icon, label 15/500, and a chevron at right.

Maps to: the Decisions record drawer. Prev and next chevrons plus J and K, close, and Esc. Identity holds the agent avatar (40px), the summary in 18/500, the mono ID with copy, and the status chip. Tabs: Overview, Timeline, Evidence.

### 136 activity timeline

- A filter row (two outline pills, 44px tall) sits at the top. At right there is a label plus a switch.
- Date separators are centered 15px secondary text ("Thu Aug 06 2026") between two 1px lines, with about 40px above and 32px below.
- Each event is a 28px square icon tile (6px radius, `bg-sunken` fill, 1px border) followed by one sentence in 15 secondary. Named objects are underlined in ink, and the time follows in tertiary.

Maps to: the Decisions drawer Timeline tab. Date format: "Thu, Aug 6, 2026", with the comma that BRIEF specifies.

### 233 export toast

- Bottom right, 24px from the panel edges, 342 x 81px.
- Approved tint fill with a 1px green border and 8px radius. A 16px filled green check sits at 20px from the left.
- Title in 15/500 ink, body in 15 secondary, and a 16px close X at the top right.
- Also in this screen: a soft "Last exported CSV" text link with a download icon next to "Export".

Maps to: every toast. "Export ready. Your CSV is in Downloads."

---

## 4. 04-agents

### 214 list with metrics

- Header row 50px: "Sequences", divider, "4 Sequences". At right are an outline icon button (new folder) and a black "+ New Sequence", both 30px.
- Toolbar 54px: pills "Starred" (star icon), "Active" (green 6px dot), and "Owner" (person icon, a 210px-wide dropdown pill). These are full radius and 30px tall. Search sits at right, 229px.
- The content area is `bg-section`. It holds the section title "Sequences" 16/500 at 24px from the top, and "Sort: Created at" (soft) at right.
- Row cards are 77px tall, with a 16px gap, a 1px border, and about 6px radius. Padding is 16px left and 16px right.
- The left block holds the name 15/500, chips (an "Agentic" blue tint, a "Draft" neutral) and a green status dot. Under it is the meta line in 15 secondary.
- Metric columns are in groups separated by a 1px x 44px divider. Each metric is the value in 15 ink on top and the label in 15 secondary under it. Groups have 20px between metrics and 20px on each side of a divider.
- At far right: a star toggle (filled amber when on) and an outline kebab, 30px.

Maps to: 7.5 Agents list and 7.6 Policies list. Components: `RowCard`, `MetricGroup`, `Metric`, `StarToggle`.

Warg note: Unify fills the star with amber. In Warg a starred agent goes to Watching, and the star fills `ink`. That avoids adding a decorative color that carries no status.

### 201 detail with metrics and table

- The detail header is 93px with two lines. The title is 18/500, followed by chips and a star. The meta line is 15 secondary. At right: an "Active" green tint pill with a dot, a 40 x 24 black switch, outline "Edit" with a pencil, and an outline kebab.
- The toolbar is 46px with dropdown pills at left and a "Version" dropdown pill at right.
- The metric strip is `bg-sunken`, padded 24px 32px (measured 32 top). Cards are `bg-panel`, 1px border, 8px radius, 16px padding, 102px tall.
- Inside a card: a 16px icon, the label 15/500, and a help icon in tertiary. The value is about 22/28. Under it a line with the first number at weight 500 ("100.0% of Total").
- The grouped card "Reply rate" contains two nested sub-cards ("Positive", "Positive + Objection"), each with a colored 6px dot, inset 8px.
- A selected card ("Total enrollments") gets a `border-strong`, darker outline.
- A section label in 15 secondary ("Enrollment metrics") separates two metric rows.
- Tabs are 44px. A filter toolbar follows the tabs, then the table.

Maps to: the Agent detail page. Cards: Autonomy (with Decided by policy, Decided by people), Approved unchanged, Bad outcomes, Reversed. Values animate with NumberFlow when the Period or Action type filter changes.

### 203 per-step stats

- The step card has a 73px header: an icon in a 40px circle, "Step 1" 15/500, then "Automatic Email" secondary, a divider, "Day 1". At right are "Show prompt" (15/500 text button) and five stats, each a value over a label, 20px apart.
- A second stat line, right aligned, uses inline value and label pairs ("0 Delivered  0% Replied").
- Between cards sits a centered "4 Days" connector with an hourglass icon.

Maps to: the Agent Limits tab. One bordered row per action type, with stats: Automatic limit, Decided, Approved, Changed, Rejected, Bad outcomes. A pencil edits the limit inline.

### 206 pause confirm

- The dialog is 504px wide. BRIEF sets 420. Header 50px with the title 15/500 and a close button. The body question is 15/500 and the explanation is 15 secondary on two lines. The footer has equal 40px buttons, Cancel (outline) and Pause (black).
- Unify uses curly quotes around the name. Warg names the agent without quotes: "Pause Support agent?"

### 207 paused state

- The header pill becomes a neutral "Paused" (grey tint, no dot), and the switch turns off (grey track).
- The toast is green with "Sequence paused!" and a body. Warg drops the exclamation mark: "Support agent paused."

---

## 5. 05-policies

### 210 unpublished changes banner (editor master)

- The top bar is 52px: a back chevron, the name 15/500, a pencil icon button, and chips (Draft neutral). At right: a static ring icon with "Saving" in 15 secondary, then a black "Publish" 36px tall.
- The second row is 39px measured (BRIEF says 48). Tabs Editor and Settings at left with a 2px underline. Centered stats: "Total steps 4", "Days to complete 13", "Automation 75%". Labels secondary and values ink, 24px apart.
- The body is split 713 / 476 in Unify (60/40). BRIEF says 50/50, so Warg splits evenly.
- The left pane header is 52px: "Step 4" 15/500 plus "Phone call" ink 15, and a close X at right, then a divider. The form has 32px padding: a 40px icon circle with the title at 22/500 (Warg uses 18/500) and a description in 15 secondary, then labeled fields in rows.
- The right pane is `bg-section` with no visible dots in this screenshot (dots do show in 64). Warg adds dots per BRIEF.
- The banner floats 16px from the pane edges, full width, 48px tall. It has an `accent-soft` fill, a 1px border, and 8px radius. A pencil icon and text sit at left. At right are an underlined "Discard draft" and an outline pill, "See published version".
- Nodes are 341px wide (BRIEF says 380), with a 1px border and about 6px radius. A node is an icon circle plus "Day 5" (a neutral chip) "Step 2" 15/500 over "Automatic Email" secondary, with a trash icon at right. A divider follows, then a detail line.
- Wait pills are 52px tall, full radius, with an hourglass icon, "Wait 4 Days" 15/500, and trash.
- Connectors are a 1px line. "+" buttons are 24px circles, outline, with a tertiary plus, spaced 32px from the nodes.

Maps to: 7.6 Policy editor. Trigger node, condition nodes, outcome pills ("Send to Support leads", "Block"), and the + palette.

### 208 add step palette

- When "+" is clicked, the left pane switches to "Step 1 Add a step". Its title is "Add a step" plus a description.
- Rows are bordered cards 74px tall with a 16px gap. Each holds a 40px icon circle at left (1px border) and a title 15/500 over a description 15 secondary.
- When nothing has changed, "Publish" sits disabled in soft grey. There are no chips besides the type.

Maps to: the Warg palette. Condition, Send to a person or team, Approve a safer version, Block, Approve automatically. The palette opens in the left pane (as in Unify), not as a popover.

### 212 publish confirm

- The dialog is 429px wide, within 2px of BRIEF's 420. The header is "Publish changes". The body question is 15/500 with one line of secondary text. The footer has equal Cancel and Publish.
- When saved, the top bar shows "Saved" with a check in secondary.

### 213 published toast

- 342px wide, green tint with a green border, a check icon, title "Successfully published Sequence", and a body that wraps to three lines.
- Warg copy: "Published. Refunds over limit is now version 5." The title stays short, and the body only appears if needed.

### 64 inline edit affects pending

- A full-bleed tinted strip sits under the detail header, 50px tall: a pencil icon, "Editing Sequence template" 15/500, and secondary text "Publish to update 5 draft enrollments". At right: "Saved" secondary, an underlined "Reset", and a black "Publish".
- "Previewing:" line: an avatar plus name plus meta, in 15.
- A node on a dotted canvas has a drag handle (six dots) in a 28px tile to the left of the card.
- An outline "+ Add step" button sits under the flow.

Maps to: the notice "Publishing will re-check 3 actions waiting in Approvals." I place it as an inline notice under the unpublished banner. Drag handles on condition nodes use dnd kit.

---

## 6. 06-settings

### 244 profile (view), 253 profile (edit), 254 avatar crop

- The settings nav is 190px wide in Unify (BRIEF says 200) with a right border. Group labels are 13 secondary at 24px above each group. Items are 34px with a 16px icon, 8px gap, and 15 label. The selected item is `bg-selected` with 6px radius.
- The content column is 590px wide, centered in the remaining space, with its title 64px from the top.
- Page title 18/500, then the description 15 secondary, then 32px of space, a 1px divider, and 32px more.
- Section: the title 16/500 and the description 15 secondary at left, with an outline "Edit" at right.
- The avatar is 54px (BRIEF says 56), a circle with initials on a pale fill. Name 15 ink, email 15 secondary.
- The bordered row group has 50px rows, 1px dividers, and 16px side padding. Each row has an icon, a label 15/500, and a value at a fixed column (252px from the left) or an underlined "Add title" link.
- In edit mode, the section action becomes black "Save" plus a text "Cancel". An info callout appears (`bg-sunken`, 8px radius, info icon). Fields are 34px tall with labels 15/500 above. Read-only fields use the `bg-sunken` fill.
- The crop dialog is 504px wide. It holds a 228px square image with a circular mask (the outside is darkened), and a zoom slider under it, 240px wide, with a 10px ink thumb and a 2px track. The footer has equal Cancel and Apply.

Maps to: 7.7 Profile. Content max width is 640 per BRIEF.

### 236 avatar menu, 237 theme submenu

- The menu is 234px wide (BRIEF says 280), anchored under the avatar at top right. Warg anchors it above the profile row in the sidebar, opening upward.
- The first block holds the workspace name 15/500 (truncated) and "Pro plan, 1 member" 14 secondary. Then the email in 14 secondary.
- The Theme row: an icon, "Theme", and an inline select 145px wide at the right of the row, showing the gear icon plus "System" plus a chevron.
- The select opens a listbox under itself: Light, Dark, System with icons, and a check on the current choice.
- Settings, then Logout, each 34px.
- There are no dividers between groups. Spacing alone separates them. Warg keeps that.

### 262 notification matrix

- The page title has a "Docs" outline button at right. Tabs Personal and Workspace sit under it.
- Slack card: the Slack logo, "Select your Slack profile" 15/500, a description, and at right a select "Select a Slack user".
- The matrix card has a group header with "My tasks and updates", a description, and column headers Slack, In app, and Email with master checkboxes, plus a collapse chevron.
- Each row is a nested bordered card: title 15/500, description 15 secondary, and three checkbox cells separated by vertical dividers, 128px each.
- Checkboxes are 16px with 4px radius. When checked they are ink-filled with a white check. The Slack column is disabled (faint) until Slack is connected.

Maps to: Notifications. Warg uses a single bordered table: the rows from BRIEF, the columns Slack, In app, Email, and checkboxes in each cell. The Slack column stays disabled until Slack is connected, which explains the empty column.

### 276 team members, 275 invite modal

- Title "User management" and a "2 users" count under it, with a black "+ Invite" at right.
- Tabs "Users 2" (with a count chip) and "Requests".
- Search (229px) and a role select ("All", 124px).
- The bordered table has a 50px header with sortable columns (Name, Email, Permissions, each with an up-down icon). Rows are 62px.
- A pending row shows a dashed circle avatar and the name as an underlined tertiary "Pending Invitation", plus a trash icon.
- The role select is inline per row. Your own row's select is disabled (soft).
- The invite dialog is 476px wide. The emails field accepts tokens (each email as a chip with an X). It has a Permissions select and an info line with an icon. The footer has equal Cancel and Send invite.

Maps to: Team. Tabs "Members" and "Pending". Roles: Admin, Approver, Auditor.

### 250 integrations

- Search is 381px wide at the top.
- Group labels are 15 ink at 24px above each group (BRIEF says 13 secondary).
- Rows are bordered cards 70px tall with an 8px gap. Each holds a 37px logo tile (border, 6px radius), name 15/500, and description 15 secondary. At right is an outline "Connect" (30px), or a green "Connected" with a 6px dot and a chevron.
- A disabled Connect uses a soft fill with tertiary text, and an info line inside the card explains why.

Maps to: Integrations. Logo slots are 32px.

---

## 7. 07-shared-patterns

### 186 wizard choose step, 190 wizard map fields

- The dialog is 926 x 761 in Unify. BRIEF sets 880 x 600.
- The left rail is 219px (BRIEF says 200) on `bg-section` with a right border. The rail title is 18/500 at the top. The step list sits at the bottom of the rail: 38px items with a 16px status circle (grey filled check means upcoming, green check means done, and the current step has a `bg-selected` row).
- The content header is 50px: the step title 15/500 and a close button.
- Choice cards sit in two columns with a 16px gap. They are 160px tall with 1px border, a 28px icon at the top left, and a radio at the top right. The title is 15/500 and the description 15 secondary. A selected card gets a `border-strong` outline and a filled ink radio.
- The map table is bordered with a 46px header. Rows are 62px on a `bg-section` tint: a select at left, an arrow icon column, the target field, and an example in tertiary.
- An info strip sits under the header (`bg-sunken`).
- Footer: an outline Cancel or Back (with a chevron) at left, and a black Next at right.

Maps to: the Connect agent wizard. Steps: Choose source, Authorize, Choose actions, Set limits, Review. Warg keeps the step list at the top of the rail under the title, because five steps in a 600px dialog fit without leaving a gap.

### 183 side sheet form

- The sheet is inside the panel, attached to its right edge, full panel height, 895px in Unify. BRIEF sets 480. The rest of the panel dims.
- The header is 52px with the title 15/500 and a close button. The body has 32px padding. The footer is 70px with a top border: an outline "Back" at left and a disabled soft "Create List" at right.
- Bordered option cards have a radio at left, icon plus title, and a description.

Maps to: the Change sheet, the Evidence sheet, and settings sheets.

### 103 destructive confirm

- The dialog is 494px wide. Title "Delete "Daily Product Design Hiring Scout"?" in 15/500. The body is three lines of 15 secondary.
- The destructive button is an outline with a red border and red text.
- BRIEF asks for a filled Rejected button, and BRIEF wins.

### 105 empty state, 180 empty state with preview

- Left aligned. The headline is serif at about 40px on two lines, starting at x 172, about 200px from the top of the panel.
- 24px gap, then a two-line description in 15 secondary with underlined links. Then 32px, and one or two buttons (black plus outline).
- To the right sits a faded preview of real rows (a list or table), 450px wide. It fades out toward the bottom and right with a gradient mask.
- Warg uses Newsreader 28 per BRIEF. Preview rows sit at 40% opacity. The last row steps down to 20% instead of a gradient fade.

### 238 dark mode home, 241 dark mode list

- Dark mode keeps every border, layout, and density. The app background and panel sit two close steps apart (`#141414` behind, `#1C1C1C` panel).
- The primary button inverts to white with dark text. Tinted chips become low-alpha fills with bright text ("Agentic", "Draft", "Demo").
- The unread dot turns a lighter amber.
- Borders stay at about 1 lightness step above the panel.

Maps to: every Warg screen in dark mode, using BRIEF's dark tokens.

---

## 8. 08-later-phase (consistency only)

- 24 chat home: the greeting is serif at about 36px, centered, on two lines ("Afternoon, Alex." / "Who are we prospecting today?"). This is the model for the Approvals empty state.
- 40 chat with table: a dense data table in a pane, with numbered rows. Not built.
- 229 insights: two charts with legend dots and help icons, pills for "Filter by" and "Pivot by". Not built. It confirms that metric values use 22 to 28 regular, never bold.

---

## 9. What I take from Arc, Beautiful UI, and Emil Kowalski

The Arc MCP server was not connected in this session, so I read Arc through its skill file (`/r/arc-skill.json`) and its component pages instead: Button, Command palette, Confirm morph, and the Inbox triage block.

| Source | Detail | Where in Warg |
|---|---|---|
| Arc skill | Keyboard focus gets a ring and pointer focus does not (`:focus-visible` only) | Every primitive. A 2px `accent` ring with a 2px offset |
| Arc skill | Icon-only buttons are named for the object: "Skip Refund $2,000.00 to Dana Whitfield", not "Skip" | IconButton requires `label` |
| Arc skill | Composite widgets get one tab stop with arrow keys inside | Tabs, segmented control, queue list (roving tabindex), menus |
| Arc skill | Overlays trap focus, return it to the trigger, and close on Escape | Dialog, Sheet, Drawer, Menu, Command |
| Arc skill | Async status goes in `aria-live="polite"`. Color is never the only signal | Toasts, the decision bar outcome, and status chips (they always carry text) |
| Arc skill | Reserve space for changing values so neighbors do not jump | Counts in chips and buttons ("Approve selected (0)") use tabular nums and a min width |
| Arc skill | Success is confirmed in place, not only by a toast | After a decision the queue circle fills and the bar shows the outcome. The toast is secondary |
| Arc skill | Never read `window`, `localStorage`, or `Date.now()` in the first render | Theme, the greeting ("Afternoon"), and relative times are computed after mount from a fixed mock "now" |
| Arc button | `loading` uses `aria-disabled` rather than `disabled`, so focus is kept | Button `loading` prop |
| Arc button | Hover styles only on `(hover: hover) and (pointer: fine)` | Global `@custom-variant hover` |
| Arc command palette | Focus stays in the input via `aria-activedescendant`. Esc clears the query first, then closes. Results scroll inside about 342px | Command dialog (cmdk does the same) |
| Arc inbox triage | Focus moves to the next row after an item leaves, and to the heading when the list empties. Moves are announced politely | Approvals queue after a decision |
| Arc inbox triage | Single-letter shortcuts are exposed with `aria-keyshortcuts` | Decision bar buttons and queue rows |
| Arc confirm morph | Ignore presses for about 280ms after a confirm opens, to stop accidental double confirms | Reason row Confirm, and every confirm dialog's primary |
| Arc confirm morph | Timers pause on hover and on a hidden tab | Undo window (5 seconds) on toasts |
| Beautiful UI approval card | Paging as "1 / 3", Skip next to the primary, the primary disabled until an option is chosen, "Something else" as an inline field in the list | The Change sheet choice cards and "Other amount" |
| Beautiful UI task rows | A status chip with a filled check icon at 14px plus a pale tint | StatusChip with icon |
| Beautiful UI flowchart | The trigger card names the event in plain words ("New order created"), with the condition chain joined by "If" and "and" | Policy canvas node copy |
| Beautiful UI filter table | Live counts inside filter chips ("To do 2") | Decisions tabs show counts. Approvals filter pills show counts once a value is chosen |
| Emil | Never animate keyboard-initiated or very frequent actions | Queue J and K, the review card swap, and the command dialog toggle are instant. The decision bar has no motion on key press |
| Emil | ease-out custom curve `cubic-bezier(0.23, 1, 0.32, 1)` for enter, faster exits | Menus, dialogs, sheets: 140ms enter, 100ms exit |
| Emil | Popovers scale from their trigger with `transform-origin` from the Radix variable, while modals stay centered | Menu, Select, Popover, Tooltip |
| Emil | Buttons press to `scale(0.97)` | Button and IconButton `:active`, 100ms. This is direct feedback to a press, so it is allowed under 5.7 |
| Emil | Tooltips: delay the first one, then open neighbors instantly with no animation | Tooltip provider: 400ms delay, `skipDelayDuration` 300ms, no transition on subsequent tooltips |
| Emil | Use transitions, not keyframes, so motion stays interruptible | All overlay motion uses CSS transitions with `data-state` and `@starting-style` |
| Emil | Reduced motion keeps opacity and removes travel | Global rule: under `prefers-reduced-motion`, translate and scale go to 0 and fades stay |
