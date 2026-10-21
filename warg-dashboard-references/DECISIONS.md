# Warg dashboard: decisions

These are the decisions BRIEF.md does not fully specify, each with a one-line reason. When a source disagreed, BRIEF.md won first, then the Unify references, then my judgment. This file grows after every build step.

---

## 1. Stack and libraries

| Decision | Reason |
|---|---|
| Next.js 16 App Router, React 19, TypeScript strict, Tailwind 4.3 | These are the current stable releases. BRIEF names the stack, not the versions |
| `npm` with a committed lockfile | One package manager, and Vercel detects it without configuration |
| Radix UI primitives (`radix-ui` package) underneath Dialog, Sheet, Drawer, Menu, Select, Popover, Tooltip, Tabs, Toggle, Checkbox, Slider | They handle focus trapping, return focus, Escape, typeahead, and collision handling correctly. BRIEF allows behavior libraries as long as the visuals are ours. They are unstyled, so no kit look leaks in |
| No shadcn package as a dependency. Primitives are written fresh in `components/ui/` over Radix | BRIEF bans prebuilt kits as dependencies. Writing the source ourselves keeps every class on our tokens |
| `class-variance-authority` and `tailwind-merge` for variants | They give small typed variant maps and safe class overrides without a runtime design system |
| No Framer Motion | Every allowed motion is a 140ms opacity and 4px transform, which CSS transitions and `@starting-style` cover with zero JavaScript. They also stay smooth under load, as Emil's skill points out |

### The eight optional libraries

| Library | Use | Where | How it is styled |
|---|---|---|---|
| cmdk | Yes | Command dialog (Cmd+K) | Headless. Rendered inside our own Dialog so the scrim, radius, and motion match. Items are 40px, group labels are 13 secondary, and the active item uses `bg-selected` |
| Sonner | Yes | Every toast | Use `toast.custom()` with our own `Toast` component. Override Sonner's enter offset so it moves 4px instead of its default 100%, with a 140ms ease-out transition. Keep its queue, pause on hover, pause on a hidden tab, swipe to dismiss, and its live region. Position bottom right, 24px from the panel edges, `expand` on so toasts never fan out with scaling, 5 seconds by default. Fallback if the override fights its internals: a 60-line toast store of our own with the same API |
| react-virtuoso | Yes | Decisions table (`TableVirtuoso`) and any list that can pass 100 rows (Decisions tab on Agent detail, Versions) | It keeps a real `<table>` for semantics, supports a fixed header and a sticky first column via CSS `position: sticky`, and `groupCounts` for grouped rows. 150+ rows is small, but virtualizing keeps the table ready for real data |
| input-otp | Yes | Verify code | It renders one real input under the slots, so paste, SMS autofill (`autocomplete="one-time-code"`), and password managers all work. Styled as one 48px field with six unboxed digit slots inside, to match Unify's single field in 287 |
| NumberFlow | Yes, narrowly | Metric values on Agent detail and the Decisions count in the header row, only when the user changes a filter, the period, or a tab | That is motion in direct answer to a user action, and it respects reduced motion by default. Tabular nums. It does not animate on first paint (`animated` is false until mount), and the continuous plugin is off |
| dnd kit | Yes | Reordering condition nodes in the policy editor | Sortable with keyboard sensors (Space to lift, arrows to move), so reordering works without a mouse. No drop animation beyond the 140ms settle |
| Leva | Yes, development only | `/dev/ui` only, to tune spacing and radius tokens live | It is imported dynamically behind `process.env.NODE_ENV === "development"`, so it never enters a production bundle. Changes write to CSS variables on `:root` so nothing is hard-coded |
| Liveline | No | None | Nothing in scope is real-time (Exposure is out of scope). It also animates continuously with pulses and breathing loading lines, which section 5.7 bans |

Not used: Framer Motion, React Hook Form (forms are small, so native state and inline validation are enough), date-fns (one `lib/format.ts` with `Intl.DateTimeFormat` covers every format), and any chart library (no chart is in scope).

---

## 2. Tokens and type

| Decision | Reason |
|---|---|
| Tokens live as CSS variables on `:root` and `[data-theme="dark"]`, mapped into Tailwind with `@theme inline` | One definition, both themes, and Tailwind classes like `bg-panel` and `text-ink-secondary` |
| Theme is applied with a `data-theme` attribute set before paint by a tiny inline script that reads the saved choice, defaulting to System | Avoids a light flash on load in dark mode, and avoids reading `localStorage` during React's first render |
| Dark status tints: the light text hue at 14% alpha over `bg-panel`, text lifted to a lighter step of the same hue (`#7FD3A0` approved, `#A8B3F0` changed, `#E9B864` waiting, `#F09A8C` rejected, `#B6BBC2` reversed) | BRIEF says text "at full strength". The light-mode text colors fail AA on a dark panel, so "full strength" has to mean the bright step of the same hue |
| Dark mode `border-strong`, `bg-button-soft`, and `accent-border` are added to BRIEF's dark table as `#353A40`, `#1C1F23`, `#323A6E` | BRIEF lists these only for light. The values sit one step above their neighbors, as the light ones do |
| A form field height of 36px (settings, onboarding, dialogs), between the 32px toolbar and the 48px auth sizes | Unify's settings and onboarding fields measure 34 to 36px. BRIEF only names the toolbar and auth sizes |
| Dialog and sheet footer buttons are 40px | BRIEF says 40 for confirm footers. Using it for every footer keeps them consistent |
| Line height token per size, from BRIEF 5.5. No other font sizes exist | The type scale stays closed, so nothing drifts |
| `font-feature-settings: "tnum"` is a utility applied to money, counts, times, and IDs only | Body text keeps proportional figures, which read better in sentences |
| Money format: `$2,000.00`, always cents, via `Intl.NumberFormat("en-US", { style: "currency" })`. Large audiences use grouped integers, "1,940,000 customers" | BRIEF 5.5 |
| Relative wait times: "2 min", "14 min", "1 hr 5 min", "3 hr" | Short and scannable in a 14px line. Never "ago" in the queue, because the meaning is "waiting for" |
| Dates: "Thu, Aug 6, 2026" for separators, "Oct 12" in lists, "10:42 AM" for times | Matches BRIEF's examples |
| Mock "now" is fixed at Sun, Oct 18, 2026 2:30 PM, and the greeting is computed from it | Stable screenshots and no hydration mismatch. The greeting reads "Afternoon, Priya." |
| The focus ring is 2px `accent` with a 2px offset in the panel color, `:focus-visible` only | WCAG-visible, and matches Arc's rule that pointer clicks do not show rings |
| Hover styles are gated behind `@media (hover: hover) and (pointer: fine)` | No sticky hover states on touch |

---

## 3. Motion

| Decision | Reason |
|---|---|
| One easing token, `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`. Enter 140ms, exit 100ms | BRIEF sets 140ms ease-out. A strong custom curve feels quicker than CSS `ease-out`, and faster exits feel responsive (Emil) |
| Menus and popovers: opacity plus 4px translate toward the trigger, plus `scale(0.98)` from the Radix transform origin | Origin-aware and within BRIEF's 4px limit |
| Dialogs: opacity plus 4px rise, centered origin. Scrim fades in 140ms | Modals stay centered (Emil) |
| Sheets and drawers: 16px slide plus opacity, 140ms | BRIEF 5.7 |
| Reason row in the decision bar: rises 8px from inside the bar, 140ms | BRIEF 7.3 names 8px for this one element |
| Button press `scale(0.97)` at 100ms | Direct feedback to a press. It does not loop and is not a hover lift |
| Instant, never animated: queue selection, J and K, the review card swap, tab changes, opening the command dialog with the keyboard, theme change | Keyboard and very frequent actions must not animate (Emil, BRIEF "swaps instantly") |
| Command dialog opened with a click still uses the dialog fade. Opened with Cmd+K it appears without animation | It is used many times a day from the keyboard. The click path is rarer and benefits from orientation |
| Reduced motion: every translate and scale is removed, and fades stay at 100ms | Emil: reduced means gentler, not nothing. Fades still help comprehension |
| The only spinner is the "Saving" ring in the policy editor, plus the same static ring inside a loading button | BRIEF 5.7 allows exactly this one. Loading buttons reuse it so there is one spinner in the whole product |
| No skeleton shimmer. Loading states show static placeholder blocks in `bg-sunken`, or the previous content dimmed to `ink-tertiary` as in Unify 62 | BRIEF bans shimmer. Unify itself dims in place |

---

## 4. Shell

| Decision | Reason |
|---|---|
| Overlays (scrim, dialogs, sheets, drawers) are portaled into the panel, not the body. The scrim covers the panel only and the sidebar stays undimmed | Unify dims only the panel in 111, 153, 206, 212, and 275. It keeps the frame calm. Focus is still trapped, and the sidebar is `inert` while a modal is open |
| Toasts portal into the panel too, so "24px from the panel edges" holds | BRIEF 8 |
| The avatar menu opens upward from the sidebar profile row, aligned to its left edge, 280px wide | BRIEF puts the profile at the bottom of the sidebar. Unify's version hangs from a top-right avatar |
| The sidebar collapse state is saved per viewer in `localStorage` and read after mount | It is a per-viewer convenience. The first render is always expanded so the server render matches |
| The collapsed sidebar is 56px, with Watching hidden and agents reachable from Cmd+K | Five 16px avatars without names are not recognizable. Hiding them is clearer than a column of letters |
| Notifications opens a 360px popover from the bell, listing the latest five events in timeline sentence style, with "Mark all as read" | BRIEF names a Notifications item with a count but no screen. A popover avoids inventing a page outside scope |
| Help opens a menu: Keyboard shortcuts, Documentation, Contact support | Same reasoning. Keyboard shortcuts opens a dialog listing every shortcut |
| Workspace switcher: a menu listing "Fieldstone" (checked) and a disabled "Add workspace", with the reason "Ask your admin" | Gives the chevron a real job without inventing multi-workspace logic |
| The Watching group shows agents only (Support agent and IT agent are starred by default). Saved views are listed in the Decisions view select, not in Watching | Mixing two object types in one short list makes it harder to scan. BRIEF allows either |
| The Approvals count chip in the sidebar uses Waiting colors, 20px tall, 600 weight | BRIEF 6 |
| Below 768px the sidebar becomes a Sheet from the left, opened by a menu button at the top of the panel | BRIEF 13 |

---

## 5. Approvals

| Decision | Reason |
|---|---|
| The selected queue card keeps `bg-panel` with `border-strong`, without Unify's faint blue tint | A tint would read as "Approved with changes", which has the same hue in Warg's status set |
| Queue rows are a `listbox` with roving focus. Arrow keys and J and K move, X toggles the circle, Enter opens the selected item in the card, and A, R, E act on it | One tab stop with arrows inside (Arc), and the keyboard layout from BRIEF |
| Shortcuts are ignored while typing in any input, and they are announced through `aria-keyshortcuts` | Prevents an "a" typed in the reason field from approving, and makes the keys discoverable |
| The reason row is prefilled and its text selected, so typing replaces it and Enter confirms the default | A decision is two keystrokes (A, Enter) yet still records a reason, as BRIEF requires |
| Confirm ignores presses for 280ms after the reason row opens | Prevents a double-tapped A plus Enter from confirming by accident (Arc confirm morph) |
| After a decision: the circle fills in its status color, the bar shows "Approved" with an underlined "Undo" for 5 seconds, then the next item is selected. The decided item is removed when the user moves on | BRIEF 7.3 and Unify 60. Success is confirmed in place, not only by a toast (Arc) |
| Undo is offered in the toast and in the bar, and Cmd+Z works for 5 seconds | Recovery has to be obvious and fast |
| Bulk approve: "Select all within policy" ticks only items whose amount is within the agent's limit for that type plus 10%, with a tooltip that explains the rule. "Approve selected (n)" opens a confirm dialog listing the count and total amount | The name promises a rule, so the rule is stated. Bulk money actions deserve a confirm |
| "Close to timing out" means less than 30 minutes left | Concrete and testable. Two mock items fall inside it, as BRIEF asks |
| Evidence rows open a 480px side sheet showing a static, clearly labeled preview of the source record (order lines, photos as placeholders, chat transcript) | BRIEF says each opens in a side sheet |
| "Assigned to me" and "Everyone" is a segmented control (radio group), not tabs | Two views of the same data (Arc's rule) |
| Approvals error state: a Banner in the Rejected tint at the top of the canvas, "Could not load this action. Check your connection and try again." with a "Try again" button | Errors say what happened and how to fix it (BRIEF 11) |

---

## 6. Decisions

| Decision | Reason |
|---|---|
| Display menu column chips: active is `bg-selected` with `ink` text and a 1px `border-strong`. Inactive is outline with `ink-secondary` text | Unify fills active chips black. Six black chips in one popover would be the heaviest thing on the screen, which breaks "one black button per area" |
| Filters and the active tab live in the URL query (`?status=approved&agent=support`) | "Review evidence" on Agent detail can deep-link a pre-filtered view, and the browser back button works |
| The view select lists "All decisions" plus two saved views ("Refunds over $1,000", "Escalated to Maya"). Saving adds to it in local state | Shows the saved-view loop end to end without a backend |
| A dirty view shows "Reset" and a black "Save" at the right of the toolbar, as in Unify 159 | Makes it visible that filters have changed |
| Search expands from an icon button to the 240px field on click or "/", and stays expanded while it holds a query | Unify 166. It keeps the toolbar calm when not searching |
| Row click opens the drawer. Shift+click and checkboxes are not included | No bulk actions on the record exist in scope, so a checkbox column would be noise |
| Drawer J and K (and the chevrons) move through the current filtered and sorted list, and wrap off at the ends (the chevron disables) | Prev and next must follow what the user sees |
| Export writes a real CSV of the current filtered rows with a Blob download, then shows the toast | The toast says the file is in Downloads, so it has to be true |
| Mock record hashes are SHA-256 style hex strings, shown truncated to 12 characters with copy | Real-looking, and the full value is reachable via copy (Arc long-content rule) |
| Waiting decisions show "None yet" in Decided by and Outcome, in tertiary | Never an empty dash |

---

## 7. Agents

| Decision | Reason |
|---|---|
| A starred agent's star fills `ink`, not amber | Amber is the Waiting color in Warg. A filled ink star is clear without adding a decorative color |
| Agent avatar hue: six muted hues (slate blue, teal, plum, olive, rust, steel) picked by a stable hash of the agent id, white letter | BRIEF says "muted hue derived from the agent id". A fixed small set keeps contrast at AA for the white letter |
| Autonomy means the share of actions decided by policy without a person, over the period | It is the number that should rise over time, which is Warg's story |
| Raise limit confirm: "Raise the refund limit to $1,000.00? Support agent will approve refunds up to $1,000.00 without asking. Refunds over limit becomes version 5." Buttons: Cancel, Raise limit | Names the action and its consequence in plain words |
| Dismissing the suggestion asks for nothing, hides it, and shows a toast with Undo | Dismissing is low risk and reversible, so a dialog would be friction |
| Inline limit edit: the pencil turns the value into a 32px money input with Save and Cancel. Enter saves and Esc cancels. Saving shows the same confirm as Raise limit when the value goes up | Raising a limit is the risky direction. Lowering applies directly with a toast |
| The connect wizard's Authorize step shows a mock "Connect Decagon" button that flips to "Connected as fieldstone-support" | Shows the step without real OAuth |

---

## 8. Policies

| Decision | Reason |
|---|---|
| The plain-English sentence is generated from the nodes and is read-only. Editing nodes updates it live | BRIEF says it "stays in sync". Free text that parses back into conditions would be fragile and could mislead |
| "Saving" shows for 600ms after each change, then "Saved" with a check | Makes the autosave visible, using the one allowed spinner |
| The trigger node cannot be deleted or moved. Condition nodes can be reordered with dnd kit (handle plus keyboard). Outcome nodes stay last | Keeps every graph valid, so the sentence is always readable |
| "See published version" opens the Versions diff for draft against published | Reuses one diff view instead of a second read-only editor |
| Versions diff: removed words are struck through in the Rejected text color on its tint, added words are in the Approved text color on its tint, word-level | BRIEF 7.6. Word-level diffs are easier to read than line-level ones for sentences |

---

## 9. Settings, sign in, onboarding

| Decision | Reason |
|---|---|
| The settings content column is 640px on every settings page, Team and Notifications included | BRIEF fixes 640. Unify widens some pages, but three table columns fit at 640 |
| Settings nav "Agents" under Connections links to the Agents list page | Avoids duplicating the agent list inside settings |
| Workspace General: workspace name, website, default currency (USD), default approval timeout (4 hours), with Save | BRIEF lists "General" without fields. These are the settings an admin of an approvals product would expect |
| Photo crop: drag to pan and a Radix Slider to zoom (1x to 3x). Apply renders the crop to a canvas and uses it as the avatar in local state | A real crop, without a dependency |
| Invite emails field: tokens on Enter, comma, or paste, validated inline | Matches Unify 275 |
| Forgot password uses a label above the field, not Unify's notched floating label | No other field in Warg uses a notch. One field style throughout |
| Auth photo: generated with no people or screens, dark textured raven feathers, saved as `public/auth-background.jpg`. Until then the `#15171A` token fill shows | BRIEF photo direction. The fill is a named token, `bg-auth-photo`, not a raw hex in a component |
| The floating product card on auth is a static render of the real QueueItem component at 0.9 scale, not a screenshot | It stays crisp in both themes and is always on-brand |
| Mock sign-in accepts any email. The password "fieldstone" passes and anything else shows the error. Code "123456" passes | Lets every state be exercised and screenshotted |

---

## 10. Where Warg departs from a Unify pattern

| Unify pattern | Warg choice | Why it is better for Warg's users |
|---|---|---|
| Top navigation tabs | Left sidebar (BRIEF) | Room for a live Waiting count and pinned agents, which an approver checks all day |
| Black filled active chips in the Display menu (168) | Soft selected chips | Keeps one dark element per area, so Approve and Publish stay the obvious primary |
| Amber filled star (214) | Ink filled star | Amber means "waiting" in Warg's status set. Reusing it would mislead |
| Faint blue tint on the selected queue row (48) | Neutral card with a stronger border | Blue means "approved with changes" in Warg |
| Outline red destructive button (103) | Filled Rejected button (BRIEF) | A destructive confirm should be unmistakable for controllers moving money |
| Floating notched label (286) | Label above | One field style everywhere |
| Wizard step list at the bottom of the rail (186) | Step list at the top, under the rail title | Five steps in a shorter 600px dialog. The eye reads steps before content |
| Gradient fade on empty-state previews (105, 180) | Stepped opacity, 40% then 20% | Gradients are banned. The stepped fade gives the same "this is a preview" signal |
| Dotted gradient textures (13, 16) | Plain surfaces | Gradients are banned, and the texture carries no information |
| Exclamation marks in toasts ("Export complete!") | Plain statements ("Export ready.") | BRIEF copy rules. Calm, factual confirmations suit an audit product |
| Middle dots in meta lines | Vertical 1px dividers or commas | BRIEF 5.3 |
| Hyphen for empty cells (178) | "None" or "None yet" in tertiary | A lone hyphen reads like a dash and says nothing |

---

## 11. Generic foundations (from the context update of Oct 18, 2026)

Warg is one platform for every action agents take with money and with customers. Support refunds are only the first market. The record, the policy engine, the timeline, and the data layer must therefore work for any action type, agent, vendor, and customer. These are the changes I made to BRIEF section 9 to get there, plus the rules that keep them generic.

| Change | Reason |
|---|---|
| `ActionType` is an open string id (`type ActionTypeId = string`) backed by a registry, `lib/action-types.ts`. Each `ActionTypeDefinition` holds `id`, `label` ("Refund"), `noun` ("refund"), `domain` (`"money" \| "customer" \| "access" \| "communication"`), `icon`, `fields` (a typed schema: key, label, kind `money \| count \| text \| date \| person \| reference`), `limitKind` (`"amount" \| "count" \| "none"`), and a default `reversibility` | Adding an action type becomes a data change. No component switches on `"refund"`. BRIEF's seven types become seed entries |
| A new seed type, `customer_promise` (domain `customer`, limit `none`, for example "Promise a replacement to Ana Ruiz by Fri, Oct 23"), joins the mock data. One of the nine waiting actions uses it | The first market includes promises to customers. Shipping one non-money type from day one proves the record, card, and policy editor do not assume an amount |
| `Vendor` is a string id with a registry (`Decagon`, `Sierra`, `Intercom`, `In-house` seeded). Agents reference a vendor id | New vendors must not need a type change |
| `Action.subject` becomes `{ kind: "customer" \| "supplier" \| "employee" \| "audience"; id: string; name: string }` instead of a bare string | The same record works for a customer refund, a supplier order, an employee access grant, and an email audience. It also lets Decisions filter by customer later |
| `Action.amount` and `currency` stay optional. Every money display goes through `formatValue(field)` from the type schema | Non-money actions render without empty amount rows |
| Agent limits become `{ actionTypeId; kind: "amount" \| "count"; value; currency?; period? }` | A limit can be "$500.00 per refund" or "20 promises per day" with the same model |
| `LimitSuggestion` uses the same limit shape for `from` and `to` | Suggestions work for count limits too |
| Policy conditions reference field keys from the action type schema (`{ field: "amount", operator: "gt", value }`). The condition form builds its Field and Operator options from the schema, and operators depend on the field kind | The policy engine never hard-codes refund fields. The plain sentence is generated from field labels and the type's noun |
| Timeline events are typed: `{ at; kind: "proposed" \| "routed" \| "assigned" \| "decided" \| "changed" \| "executed" \| "outcome_checked" \| "reversed"; actor: ActorRef; objects: ObjectRef[] }`. Sentences are rendered from one template per kind, using the type's noun | One renderer for every action type, and the text stays consistent ("Support agent proposed a refund of $2,000.00 to Dana Whitfield", "Support agent proposed a promise to Ana Ruiz") |
| `ActorRef` is `{ kind: "agent" \| "user" \| "policy" \| "system"; id }` everywhere a "who" appears (decided by, timeline, notifications) | Avatars and shapes (circle for people, square for agents) come from one place |
| `Decision.outcome` gains an optional `checks: { source: string; result: "matched" \| "mismatch" \| "pending"; note: string }[]` | Reserves space for the future money and customer-treatment audits (Stripe, Shopify, NetSuite, banks, promise kept). The data model holds it, and the Overview shows it as plain rows when present. No audit screens are built, since they are outside BRIEF section 3 |
| `lib/data.ts` exposes generic functions only: `listActions(filter)`, `getAction(id)`, `listDecisions(query)`, `getDecision(id)`, `listAgents()`, `listPolicies()`, `getActionType(id)`, `listActionTypes()`. Filters take `actionTypeIds`, `agentIds`, `vendorIds`, `subjectKinds`, and `domains` | A real API can replace the mock layer without touching components, and nothing is refund-shaped |
| The Approvals review card is built from sections driven by the type schema: field rows from `fields`, "If approved" from `reversibility`, track record counted per agent and type | A promise, a purchase order, and an access grant all render correctly in the same card |
| Decisions filter "Action type" lists the registry grouped by domain (Money, Customers, Access, Communication) | Reads as one platform covering money and customers |

Copy rules that follow from this:

- Generic surfaces say "actions" and "decisions", never "refunds". Refund wording appears only when the record is a refund.
- Empty states speak to the whole platform. Approvals: "Your agents are working inside their limits." Decisions empty: "Decisions will appear here." with "Every action your agents take, approved, changed, or blocked, is recorded here with its reason and outcome." Agents empty: "Connect your first agent." with "Bring in support, sales, finance, or IT agents from any vendor."
- Policy names and sentences use the type's noun, so a promise policy reads as naturally as a refund policy.

ADDENDUM-01 is now saved in this folder. Section 14 records how it is folded in.

---

## 12. The bar every build step is checked against

"It feels good" is not a standard, so these numbers are. Every build step's review (Part 5) checks the screens it touched against them and reports pass or fail with the measured value.

| Area | Bar | How I check it |
|---|---|---|
| Approvals | A manager makes a decision in under 10 seconds using only the keyboard | Scripted run in the browser: from page load, J to an item, A, Enter. Timed from the first key to the toast. Also checked with a mouse never touching the page: every control reachable by Tab, every shortcut shown in a key cap |
| Speed | Every page loads in under 1 second. Every interaction responds in under 100ms | Production build (`next build && next start`), measured with the Performance API in the browser: LCP per route under 1s on a cold load. Interaction to Next Paint under 100ms for queue moves, menu opens, filter changes, and drawer prev and next. The 150+ row table must stay inside this, which is why it is virtualized |
| Customer page | Someone understands a customer's full story in under 5 seconds | Built in the Customers step (ADDENDUM-01 C2). Checked by timing a first-time read of Dana Whitfield's page: the attention banner, the metric strip, and the first day of the timeline must answer "what happened, what is still open, which agents" without scrolling at 1440 x 900 |
| Audits | A controller can tell whether a month can be signed off in under 5 seconds | Built in the Audits step (ADDENDUM-01 D). The answer lives in one place above the fold: the Rejected banner with the count of blocking items, or, when nothing blocks, a plain line "October 2026 is ready to sign off." with the Sign off button |
| Craft | No console errors. AA accessibility. Light and dark both polished. Every empty, loading, and error state designed | Console read after exercising each screen. Automated axe check on each route in both themes, plus a manual keyboard pass. Each screen gets light and dark screenshots, plus its empty, loading, and error states, before it counts as done |

### How every screen is reviewed

1. **Next to Unify.** The side-by-side check from BRIEF section 13: same regions and proportions, within 2px, same hierarchy, nothing heavier or cheaper.
2. **On data built to break layouts.** Real partner logs are not available yet, so the mock data includes a hostile set until they are: names of 40+ characters ("Alexandria Konstantinidou-Whitfield"), odd amounts ($0.49, $1,000,000.00, $12,345.67), a decision whose timeline has 40 events across 9 days, an agent with 14 action types, a reason of 300 characters, a policy with 8 conditions, and a vendor name that wraps. Every screen is screenshotted with this set switched on (a `?data=stress` flag on `/dev/ui` and on each route in development). When a design partner shares logs, the same screens get rerun on their real refunds and conversations.
3. **With real people.** This one is the founder's to run: five support leads clear a queue with no help, timed, with every hesitation logged. I will add a hesitation log template to the repo (`research/queue-sessions.md`) so each hesitation becomes a tracked fix.

Before investor demos, a two-hour teardown from a senior product designer outside the team is planned. That is the founder's call, and it is recorded here so it is not forgotten.

### The demo moment

Clearing ten approvals in thirty seconds with the keyboard is the path I polish first and hardest, because it is fully inside this build's scope. To support it:

- The queue keeps BRIEF's nine waiting actions (the ten-item proposal was not approved). They span Decagon, Sierra, and in-house agents, so the cross-vendor story shows up while clearing.
- After a decision, the next item opens with focus already in place, with no extra key needed.
- Every decision is A then Enter, or R then Enter. The reason is prefilled and selected.
- No step on this path animates, waits, or shifts layout. Each key press is timed at under 100ms to paint.

The second half of the moment, opening the customer page and seeing every agent from every vendor in one story, is now in scope through ADDENDUM-01. "Open customer" in the review card links straight to it.

### Who the product is for, as it affects the mock data

- Fieldstone (online home goods, a direct-to-consumer brand) matches the ideal first customer, so it stays the mock company.
- ADDENDUM-01 G adds the Phone agent (Sierra), so Fieldstone runs two support vendors (Decagon and Sierra). That replaces my Intercom agent proposal, which is dropped. Agents count is 6.
- The vendor registry also seeds Ada as a connectable source on the Integrations page and in the connect wizard. This adds no agent and no screen.
- The roles in the mock team match the buyer map. Priya Raman (controller) is the co-signer, Maya Chen (support lead) is the daily approver and champion, and Leah Novak (compliance) is the auditor.

Customer targets, sales motion, and the vendor channel are business context. They shape copy and mock data only, and they do not add screens.

---

## 14. ADDENDUM-01: how it is folded in

### Build order

| Step | Content | Addendum work in it |
|---|---|---|
| 1 Foundation (now) | Tokens, fonts, primitives, `/dev/ui` | Also primitives the addendum needs: `AvatarStack` (max 3 then "+2"), `DateSeparator`, `TimelineEvent`, `Highlight` (Rejected tint span), `FieldCompare` (two-column field rows). The full generic data model and types for every addendum entity, so later steps never reshape it |
| 2 App shell | Sidebar, panel, menus, command, toasts | Navigation in the addendum order: Approvals, Decisions, Customers, Agents, Policies, Audits. Audits chip in Rejected colors. Customers and Audits routes as placeholders so links work. Command dialog groups gain Customers |
| 3 Approvals | Queue, card, bar, deciding | The "This customer" section in the review card |
| 4 Decisions | Table, drawer, export | Customer column after Action, the customer link in the drawer, and the drawer built with a tab slot for Reconciliation later |
| 5 Agents | List, detail, wizard | Phone agent (Sierra) in the data |
| 6 Policies | List, editor, versions | "Customer check" as a second policy type with its own trigger and outcomes (Flag for review, Block the message, Send to a person) |
| 7 Customers | List and full page | Addendum C |
| 8 Audits | Five tabs and period report with sign-off | Addendum D |
| 9 Settings | | Unchanged |
| 10 Sign in and first-run setup | | The new pitch line on the floating card |

Each step still ends with the full section 13 review and a pause for your go-ahead.

### Decisions made for the addendum

| Decision | Reason |
|---|---|
| The addendum's `TimelineEvent.type` and my typed timeline from section 11 are merged into one type: `type` from the addendum (`action`, `decision`, `message`, `money`, `commitment`, `data_access`, `flag`) plus an optional `subtype` (`proposed`, `routed`, `kept`, `broken`, `confirmed`). One stream feeds both the record drawer and the customer page | One timeline system, not two. The addendum's field names win where they overlap |
| `actor` uses the addendum's union (`agent`, `user`, `system`), and adds `policy` as a fourth kind for "Refunds over limit, version 4 sent it to Maya Chen" | Policies act in the record, and they need their own shape and name |
| `Reconciliation.system` and `CustomerCheck.rule` are typed as the addendum's unions, but read their labels from a small registry | Labels stay in one place, and new systems or rules are data changes |
| Agent names in any sentence are followed by the vendor in parentheses, "Support agent (Decagon)", on the first mention per day group in the customer timeline and in audit tables. Elsewhere the vendor goes in a secondary column or chip | The addendum's examples, while avoiding repeating "(Decagon)" on every line of one day |
| "Show message" expands inline with no motion, and the full message is shown in a `bg-section` block with 15/22 text | It is a frequent, reading-focused action. Instant is calmer |
| Audits count chip in the sidebar = the items that block sign-off: open money exceptions + customer flags + overdue commitments (7 in the mock). Unlinked data access shows in its tab and in the report, but does not block sign-off | Matches the banner's count, so the two numbers never disagree |
| The period select defaults to the current month. "Custom range" opens a two-month calendar popover built on our Popover. No date library | Keeps the dependency list unchanged |
| "Export history", "Export report", and "Download PDF" produce real files. PDFs come from a small text-only PDF writer in `lib/pdf.ts` with no dependency, and JSON exports are real JSON | The toast says the file is in Downloads, so it has to be true |
| The period report page lives inside the app panel with the standard header row ("Report", divider, "October 2026"), and the 760px statement sits on `bg-section` as one white sheet | It reads as a document, yet stays in the frame |
| Sign-off is locked state in the mock store. After sign-off, every "Mark as explained" on that period becomes "Add amendment", recorded as a timeline event | Follows the addendum's lock rule all the way through |
| The pitch line also appears as the description under "Warg" in the avatar menu and the onboarding subtitle | "Anywhere the product describes itself" |
| The 4,812 customer count is a mock total from `lib/data.ts`. The table pages through the 40 real customers and states "Showing 40 of 4,812" at the bottom | Honest about the mock without breaking the header's number |

---

## 15. Build step 1: foundation (Oct 19, 2026)

| Decision | Reason |
|---|---|
| (Superseded by the palette revision below) `ink-secondary` was `#656A71` in light mode, not BRIEF's `#6A6F76` | At `#6A6F76`, secondary text measured 4.35:1 on `bg-selected` and 4.34:1 on the Rejected tint, which fails AA. `#656A71` is the smallest change that passes on every surface it sits on (4.56 to 5.32:1). The difference is not visible at a glance |
| `ink-tertiary` keeps BRIEF's value, but it is only used for placeholders, disabled text, and decorative icons. Information such as timestamps, "None yet", and helper labels uses `ink-secondary`. Timestamps use the 13px size, so they stay quieter than the sentence | `#9AA0A7` is 2.57:1 on the panel. No grey that passes AA is still visibly lighter than secondary, so the hierarchy comes from size instead. This overrides BRIEF's "time in ink-tertiary" in favor of BRIEF's AA rule |
| Select and combobox placeholders use `ink-secondary` | They are real text in the trigger, not input placeholders, so axe holds them to AA |
| Dark `rejected-solid` is `#C04A37` | White text on the danger button needs 4.5:1. `#C9503D` measured 4.46:1 |
| The 16px type token is named `text-heading`, not `text-section` | `section` is also a color token (`bg-section`), and Tailwind resolved `text-section` as a color, which made section titles invisible |
| Two extra tokens: `rounded-tiny` (4px, for checkboxes and 16 to 20px agent avatars) and `text-avatar` (10px, only for the letter inside a 16px agent avatar) | BRIEF's scale has no value small enough for these two cases, and arbitrary pixel values are banned in components |
| Hover color is a token, `bg-hover` = `bg-selected` at 60% over the panel, mixed with `color-mix` | BRIEF specifies "bg-selected at 60%". A token keeps it out of component classes |
| Overlay motion uses keyframes keyed to Radix `data-state`, not CSS transitions | Radix keeps an element mounted until its exit animation ends, and it only listens for animations. Overlays open at most a few times a minute, so keyframes being non-interruptible does not matter there. Everything rapid (press feedback, toggle thumb, toasts) uses transitions |
| The `dot-grid` utility draws dots with a CSS mask over a token-colored layer, not `radial-gradient` | Gradients are banned, and this keeps the dot color a token in both themes |
| Inside the app, overlays portal into the panel through `PortalContainerProvider`. On `/dev/ui` each theme column provides a fixed, pointer-transparent container so overlays inherit that column's theme | One portal rule everywhere. It also lets `/dev/ui` show every overlay in both themes side by side |
| Footer buttons marked `block` are `flex-1`, so two of them always split the footer evenly | The first version used `w-full` and pushed the primary out of the confirm dialog |
| `/` redirects to `/dev/ui` until Approvals exists in step 3. Then it redirects to `/approvals`, as BRIEF says | No dead route in the meantime |
| `app/icon.svg` holds a first-pass raven mark | Removes the favicon 404. The final monoline mark is drawn in step 2 for the sidebar and replaces it |
| The Next.js dev indicator is off | It overlapped the screens under review |

### Step 1 revision: new palette and rounder corners (owner direction, Oct 19, 2026)

The owner asked for new colors and rounder corners. This overrides BRIEF 5.4 (color tokens) and BRIEF 5.6 (radius). Every token name, relationship, and rule stays the same. Only the values change.

How the palette was chosen: A1 Gallery (measured design values from live sites) was searched for calm, minimal AI and software products. The closest peers are Parloa (AI customer service agents) and Clarion (AI agents for healthcare). Both pair warm stone surfaces (`#F5F4F0`, `#F9F9F4`) with near-black ink and one deep, quiet accent: petrol teal (`#1A5663`) or dark brown. Across 324 landing feature sections, the median card radius is 12px, with the 75th percentile at 22px.

| Decision | Reason |
|---|---|
| Surfaces move from cool grey to warm stone: app `#F2F1EE`, panel `#FCFBF9`, section `#F7F6F3`, selected `#EAE8E3`, border `#E6E3DD`, border-strong `#D4D0C8` | Reads calmer and more considered than cool SaaS grey, closer to the editorial calm of Unify and of the strongest agent products on A1. Each value keeps BRIEF's lightness step, so hierarchy is unchanged |
| Accent moves from indigo `#2F3E9E` to petrol `#1D5C6B` (dark mode `#7FC1CC`) | Indigo is the default SaaS accent. Petrol reads as deep, steady, and trustworthy, fits a raven brand at night, and stays far from Approved green (hue 190 against 145). "Approved with changes" follows the accent, as it did before |
| Ink is `#1C1B19`, secondary `#67645E`, tertiary `#9C988F` (dark: `#EEECE8`, `#A8A49C`, `#75716A`) | Warm neutrals to match the surfaces. Secondary passes AA on every surface it sits on (5.28:1 on selected, 5.49:1 on the Rejected tint), so the earlier `#656A71` adjustment is no longer needed |
| Status hues stay the same, re-tinted warm: Approved `#22663F` on `#E6F4EA`, Waiting `#86570A` on `#FAF0DC`, Rejected `#9E3326` on `#FAE9E5`, Reversed `#4E4B46` on `#EEEDEA` | Status meaning must not change. Every pair is above 5.4:1 |
| Dark mode is a warm charcoal: app `#121110`, panel `#1A1917`, selected `#2A2825` | Same family as light, and it avoids the blue cast of cool dark greys |
| Radius one step rounder everywhere: controls 8px (was 6), cards, menus, toasts, and banners 12px (was 8), dialogs, drawers, and the panel 16px (was 12). Small things get a 5px `tiny` step (checkboxes, key caps, 16 to 24px agent avatars) | Owner direction "rounder". 12px is A1's median card radius, so it is common, not trendy. Pills stay full. Agent avatars stay clearly square next to round human avatars (8px at 28 to 40px, 12px at 56px), so the person and agent rule still holds |
| `ink-tertiary` stays non-informational only (placeholders, disabled, decorative icons) | It is 2.6:1 on the panel. The rule from step 1 still applies |

Review tooling: screenshots come from headless Chrome at 1440 x 900, deviceScaleFactor 1, with axe-core run on each page in both themes. The scripts live outside the repo, and their output goes to `review/step-N/`.

---

## 15b. Build step 2: app shell (Oct 19, 2026)

| Decision | Reason |
|---|---|
| Raven mark: a monoline raven head with a heavy beak and one eye dot, 1.5px stroke on a 20px grid. It was picked from four drafts (perched, head, flying, profile) rendered side by side | The head reads as a raven at 16px and 20px, where a full bird turns into noise. It also pairs with the square agent avatars without competing |
| Sidebar search is a panel-filled field with a 1px border, not a soft grey button | On the warm `bg-app`, the soft fill is the same value as the background and disappeared |
| Sidebar icons: Inbox (Approvals), ScrollText (Decisions), Users (Customers), Bot (Agents), Scale (Policies), ShieldCheck (Audits) | One literal, quiet outline icon per noun. Bot is the plainest agent icon that is not a sparkle |
| Navigation shortcuts: G then A, D, C, G, P, U, or S, within 800ms. "?" opens keyboard shortcuts | Two-key "go to" sequences are a known pattern (Linear, GitHub). They never clash with A, R, E on Approvals because they need the G prefix |
| Cmd+K first closes any open menu, select, or popover, then opens search after 30ms | A closing Radix menu returns focus to its trigger, which stole focus from the search input |
| Command search uses word matching (exact word, then word start, then substring) instead of cmdk's fuzzy score | Fuzzy matching ranked "Place purchase order" above "Phone agent" for "phone" |
| The Notifications popover opens to the right of the sidebar and lists the latest five events in timeline style, with "Mark all as read" | BRIEF names the item but no screen |
| The collapsed sidebar shows count chips at 90% scale over the icon's top right | BRIEF 6, kept small so the 56px rail stays calm |
| Below 768px the sidebar is a 280px left sheet opened from a 48px top row with a menu button. The panel drops its frame and fills the screen | BRIEF 13 |
| A "Skip to content" link is the first focusable element | Keyboard and screen reader users skip the 14 sidebar stops |
| Routes for later steps render the real header row plus a short note saying which step builds them | Every sidebar and search link resolves, and nothing pretends to be finished |

---

## 15c. Build step 3: Approvals (Oct 19, 2026)

Bar check: a keyboard-only decision (A, then Enter, from page load) measured 0.7 to 1.1 seconds to the toast in a scripted run, against the 10-second bar. Axe found no violations in either theme, and there were no console errors.

| Decision | Reason |
|---|---|
| The queue is sorted oldest first | Whatever has waited longest is on top, which is the order an approver should clear in |
| Dana Whitfield's waiting item is now a $250.00 goodwill payment from the Phone agent (Sierra) for the missed promise. Her $2,000.00 refund is already decided by Maya Chen, as ADDENDUM-01 G says. The $2,000.00 refund example in the queue is a new customer, Grace Liu | Keeps the queue and the customer story consistent. Opening Dana's customer page from the queue then shows the whole cross-vendor story, which is the demo moment |
| "This customer" sits between "Why this needs you" and "Evidence": money in 90 days, open commitments (overdue in Waiting color), audit flags (Rejected color), and the last three events | ADDENDUM-01 C. Color is used only where something needs attention |
| The selection circle is decorative (aria-hidden) and the whole row is the listbox option. X toggles it, and the row's accessible name says "selected for bulk approval" | A button inside an option is nested-interactive (axe). The row already has one tab stop with arrow keys |
| A new `border-control` token (`#8E8A82` light, `#75716A` dark) is used for checkbox, radio, and selection-circle borders | Small control boundaries need 3:1 against the panel (WCAG 1.4.11). `border-strong` is 1.6:1 |
| Reason row: prefilled with the type's most common reason and selected, so A then Enter decides, and typing replaces it. Confirm is ignored for 280ms after the row opens. Esc cancels | Every decision has a reason, without slowing the common case |
| After a decision: the circle fills in its status color, the bar states the outcome with Undo, the next waiting item is selected with no extra key, and the decided row stays (dimmed) until the person moves on. The toast repeats the outcome with Undo for 5 seconds | BRIEF 7.3 and Unify 60. Success is confirmed in place, not only by a toast |
| Toast copy is generated from the action type's domain ("Purchase order of $62,400.00 sent to Arden Textiles.", "Access granted to Sam Ortiz.") | Generic foundations: no refund-only wording |
| On Approvals, toasts sit 88px from the bottom, above the floating bar | At 1440 the centered bar and a bottom-right toast overlapped |
| Toast tints paint on a layer over an opaque panel | The dark-mode tints are translucent, and the page showed through |
| S skips (same as J), matching the Skip tooltip | One key per visible action |
| "Select all within policy" ticks money actions up to twice the agent's automatic limit, from agents with no bad outcomes for that type in 30 days. A tooltip states the rule. Approving selected asks for confirmation with the count and the total | The name promises a rule, so the rule is shown. Bulk money needs a confirm |
| The Change sheet uses a fresh form per open (keyed by action), numbered choice cards with 1 to 3 keys, an "Other amount" field (or "Something else" for non-money types), and a required reason | Unify 29, generic for every type |
| Evidence opens a 480px sheet with a labelled preview (fields, photo placeholders, or the agent's conversation summary) and says the full record opens in the source system once connected | No invented transcripts, and it is honest that sources are mocked |
| Loading shows static blocks in `bg-sunken`, error shows a Rejected banner with Try again, and empty shows the serif greeting. Each can be forced with `?state=loading`, `?state=error`, or `?state=empty` | Every state is reviewable |
| Below 768px the queue fills the screen, and tapping an item opens the review full screen with a back chevron. The segmented control hides and the toolbar scrolls sideways | BRIEF 13 |
| The sidebar Approvals count updates live as decisions are made | It must never disagree with the queue |

---

## 15d. Build step 4: Decisions (Oct 19, 2026)

Bar check: the page painted in 73 to 87ms locally on a cold navigation. Axe found no violations in either theme, and there were no console errors. The CSV export downloaded a real file.

| Decision | Reason |
|---|---|
| 413 mock decisions over 60 days come from a seeded generator (the same records on every load and on server and client): 289 approved, 52 approved with changes, 36 rejected, 7 blocked, 20 reversed, 9 waiting. Small amounts under the agent's limit are decided by policy, larger ones by a person | Enough volume and spread to test tabs, filters, grouping, and empty results honestly |
| Dana Whitfield's $2,000.00 refund is a fixed record, `dec_4Q8M2`, approved by Maya Chen on Wed, Oct 14 at 2:31 PM, so its timeline reads exactly as in BRIEF 7.4 | The showcase story has to be stable |
| The header count reflects the current filters and tab ("212 decisions") | The number always describes what is on screen |
| Grouping renders group headers and rows as one flat virtualized list | `GroupedTableVirtuoso` did not render group headers with custom table components. One list keeps virtualization and sticky columns working the same way, grouped or not |
| Group header label stays sticky to the left while scrolling sideways | The label is never scrolled out of view on wide tables |
| Filters: Status, Agent, Vendor, Action type, Decided by, Policy, Amount (Over $100.00 to Over $5,000.00), Date (Today to Last 60 days), plus Customer from deep links. Each is a submenu with checks, and submenus with more than five options get a search field | BRIEF 7.4 and Unify 159, with presets for Amount and Date instead of a range editor, since that covers audit questions without a new control |
| Filters can arrive in the URL (`?agent=agt_support&type=refund`, `?record=dec_4Q8M2`, `?view=today`) | "Review evidence" on Agents, "View today's decisions" on Approvals, and customer links can deep link to an exact view |
| Tabs share a single tab panel (the table) | Each tab's `aria-controls` must point at a real element. Axe flagged it |
| Rows are focusable, and Enter or Space opens the drawer. In the drawer, J and K move through the filtered and sorted list | Fully keyboard usable |
| Export downloads a real CSV of the current rows (including the record hash), and "Export record" downloads the record as JSON | The toast says the file is in Downloads, so it is |
| "Reverse" in the drawer menu is shown disabled | Reversal is out of scope (BRIEF 3), but the menu shows where it will live |

---

## 15e. Build steps 5 to 10 (Oct 19, 2026)

Final sweep on a production build: 20 routes, both themes. No console errors, no axe violations (WCAG 2 A and AA), largest paint 32 to 208ms locally, keyboard queue moves 12 to 34ms to the next paint, and no horizontal scroll at 375px.

| Area | Decision | Reason |
|---|---|---|
| Agents | Limits show per action type with inline edit. Raising a limit always confirms; lowering applies at once with a toast | Raising is the risky direction |
| Agents | Metric values scale with the Period select and animate with NumberFlow only on that change | Motion answers a user action |
| Agents | The connect wizard covers Decagon, Sierra, Intercom, Ada, and Custom API. Authorize is a mock connect button, and Choose actions maps vendor action names to Warg action types from the registry | Generic across vendors, and shows the mapping step from Unify 190 |
| Policies | The editor works on rules (conditions followed by one outcome). Rules reorder with dnd kit by a handle, with keyboard support. The trigger is fixed at the top | Every graph stays valid, so the sentence always reads correctly. Order matters because the first matching rule decides |
| Policies | The plain sentence is generated from the steps and is read-only | It can never drift from what the policy actually does |
| Policies | "Customer check" policies use message fields and the outcomes Flag for review, Block the message, and Send to a person | ADDENDUM-01 E |
| Policies | Versions show a word-level diff, struck through in the Rejected color, added in the Approved color | BRIEF 7.6 |
| Customers | Customers are derived from the decision record, so totals always match it. Dana Whitfield's story is hand-written and her numbers are fixed to it | The showcase has to read as one honest story |
| Customers | "Agent actions" counts everything an agent did about the customer: actions, messages, and data access, across vendors | It is the number that shows cross-vendor oversight |
| Customers | Messages expand inline with no motion | Reading is the task |
| Customers | Export history and Prepare data request produce real PDF or JSON files with a small text-only PDF writer (`lib/pdf.ts`) | No dependency, and the toast tells the truth |
| Audits | One function, `openAuditItems`, decides what blocks sign-off: unexplained money exceptions, unexplained customer flags, and unexplained overdue commitments. The sidebar chip, the banner, the tab counts, and the report all read it | They can never disagree |
| Audits | When nothing blocks, the banner turns green and offers Sign off. The controller sees the answer in the first line of the page | The 5-second bar |
| Audits | Grouped metric cards with three or more parts stack their sub-cards under the value | Three sub-cards beside the value crushed it |
| Audits | Mark as explained always needs a note, and Enter submits it. Signing off locks the period and shows the signer and a hash | ADDENDUM-01 D |
| Dialogs | Dialogs with a form focus their first field when they open | Radix focused the close button, so typing went nowhere |
| Settings | Settings live in the panel with their own 200px nav. Agents in that nav links to the Agents page | No duplicate agent list |
| Settings | The photo crop is a real crop (drag to pan, slider to zoom, canvas export at 400 by 400). The circle mask is an SVG filled with the scrim token | No raw colors and no dependency |
| Settings | Delegation sets a shared state that shows the banner on Approvals and "Away until" in the sidebar | BRIEF 7.7 |
| Sign in | Mock rules: any email; the password is fieldstone; the code is 123456. The forms say so in small print | Every state is reachable in a demo |
| Sign in | The right half uses the dark token fill, the pitch line, and a static queue card that bleeds off the edge. No photo is generated yet | BRIEF allows the fill until a photo exists |
| Sign in | The Google mark lives in `public/google.svg` | It keeps Google's brand colors without raw hex in components |
| Onboarding | Continue goes to Approvals with the guided setup column open. Completed items sink to the bottom | BRIEF 7.2 |
| Mobile | Detail header actions wrap under the title below 768px | The name was truncated to one letter |

---

## 15f. Refinement pass (Oct 19, 2026)

Audit findings that drove this pass: state lived in one tab only (approving in one tab left the other at 9 waiting, a reload lost every change, and Decisions never showed decisions made in Approvals); the connect wizard, new invites, Slack, and notification reads did not stick; there was no sign up; the guided setup ticked items off on click instead of when the work was done; avatars were flat initials; integrations had two-letter tiles instead of logos.

| Decision | Reason |
|---|---|
| All demo state lives in one external store (`useSyncExternalStore`), saved to localStorage and synced across tabs with the `storage` event. The server render always uses the seeded state, so hydration never mismatches | A decision made in one tab now shows in every tab, survives a reload, and appears in Decisions as a decided record |
| "Reset demo" in the account menu clears every change in every open tab | A clean slate before each walkthrough or investor demo |
| Owner override of BRIEF 5.8 "no gradients", for avatars only: people are Apple Contacts style monograms (one hue per person, light to deep, white initials at 600); agents read like app icons (rounded square, same treatment). The tones are deepened so white initials stay legible | Owner asked for Apple-like avatars. The gradient is confined to two avatar utilities in `globals.css` and never used elsewhere |
| Agents carry a 16px vendor logo badge at 32px and larger, except in-house agents | Shows cross-vendor oversight at a glance, without noise on small rows |
| Brand marks come from simple-icons (Stripe, Shopify, Zendesk, Intercom, Google, Okta, Jira, Gusto). Brands it does not carry (Slack, Salesforce, NetSuite, Decagon, Sierra, Ada) get a filled monogram tile in their brand color, never a redrawn logo | Real logos where licensed data exists, honest placeholders elsewhere. Brand colors are data in `lib/brands.ts`, not component styles |
| Sign up: work email (free email domains are refused with a reason), then name, company, and a password with a live strength meter, then the code, then a three-step onboarding (workspace, first agent with vendor logos, invite approvers), then Approvals with the tour | A complete first-run path. Each step can be skipped except the workspace |
| The signed-up name and company replace the seeded user in the sidebar, account menu, and greeting. Signing in as the seeded controller switches back | The product greets the person who signed up |
| Guided setup ticks a step only when the work is done: connecting an agent, publishing a policy, sending invites, or connecting Slack, in any tab. Each step expands to say why it matters with one button. A progress ring and a "Getting started" row in the sidebar show progress | The previous checklist ticked on click, which taught nothing |
| A five-step tour (queue, review card, decision bar, customers, audits) highlights the real element with a scrim cutout. It moves with arrow keys, closes with Esc, and runs once after onboarding or from the checklist | Teaches the demo path in under a minute, without looping motion |

---

## 15g. Real logos and no monograms (owner direction, Oct 19, 2026)

| Decision | Reason |
|---|---|
| Every brand shows its real mark: SVGs from gilbarbara/logos (CC0) or simple-icons, or the brand's own site icon (Decagon, Sierra, Ada, Kustomer, Gorgias, Freshdesk, NetSuite, Klaviyo, Rippling, Plaid, Ramp). Files live in `public/logos` | Owner asked for real logos. No brand is drawn by hand |
| No monograms anywhere for brands or agents. Agents wear a role glyph (headset for support, phone, tag for sales, package for procurement, key for IT, megaphone for marketing, bot otherwise) on their app-icon tile, with the vendor's logo as a badge. Non-brands (Warg API, in-house) get a plain glyph | Owner does not want square monograms. Glyphs say what an agent does at a glance |
| Integrations grew to 40 across Agent sources, Notifications, Payments and money, Commerce and ERP, CRM and marketing, People and IT, and Data. The connect wizard and onboarding offer Zendesk, Salesforce Agentforce, and Kustomer as agent sources too | Shows Warg as one control layer across every vendor and system of record |
| Full app icons (with their own background) fill the tile; single-color marks sit on a light tile in both themes | Every mark stays legible in dark mode |

---

## 15h. Audit pass and tour (Oct 19, 2026)

- The product tour now opens with a welcome dialog, then seven steps in three chapters (Approvals, Customers, Audits) across real pages. The decide step waits for a real decision. A scrim cutout keeps the target clickable. It ends with a "You're ready." dialog that leads into guided setup.
- Keyboard chords run in the capture phase and are checked before a new G chord starts. This fixes G then A starting an approval and G then G not reaching Agents. Shared helpers live in lib/keyboard.ts.
- Saved views, profile edits, the workspace name, and new policies now persist in the store and survive reloads and other tabs.
- The audits "Matched" count is now derived from the data instead of a hard-coded 9.
- Workspace and Slack copy now use the signed-in identity instead of a seeded company name.
- Removed dead code: the placeholder page and four unused data helpers.

## 15i. Sign up and profile redesign (owner direction, Oct 19, 2026)

- The auth side panel is no longer a black slab. It is a framed, dot-grid surface holding one honest product moment: an agent asks, policy checks run, a person approves, and it lands on record. A row of real vendor logos sits at the bottom.
- The form column has the Warg wordmark top left and legal links at the bottom. Every field has a visible label. The watermark behind the title is gone.
- Sign up asks for only email, name, and password. Company is inferred from the email domain and confirmed on the profile step.
- Onboarding is now "Create your profile": a labeled three-part stepper, a live avatar, the workspace address, agent count as one-tap choices, and Back on every step. A live preview of the new workspace on the right redraws with the name, role, company, connected agent, and invited approvers.
- New accounts no longer see the seeded Priya name, and finishing setup keeps the email from sign up.

## 17. ADDENDUM-02 A1: honest numbers (Oct 19, 2026)

| Decision | Reason |
|---|---|
| One seeded generator writes the whole record from Jul 1 to now: 11,288 decisions, 7,754 money checks, 21,116 customer checks, 3,058 commitments, 5,435 data access events, 2,331 customers. Each month generates decisions until its money volume is reached, so October holds exactly 1,280 money actions | A1.1. Generating to a target keeps the October headline exact while every amount, system, customer, and time varies |
| A "money action" is an executed decision that moved money: refund, store credit, goodwill payment, discount, or purchase order, approved, approved with changes, or later reversed | Reversed actions still moved money, so they are on the money audit |
| A "checked customer action" is one customer-facing decision or one agent conversation, each with one check record. Conversations are their own records (support and phone agents answering questions), which is how October reaches 3,577 | A1.1 asks for 3,000 or more. Agents answer far more customers than they act for, so most checks come from conversations |
| Commitments come from real decisions: every approved promise, plus about 1 in 6 approved refunds and credits. Six kinds (replacement, refund timing, callback, credit, delivery window, account fix), due 1 to 7 days later, kept or broken by their due date | A1.1 asks for varied types, dates across the month, and linked decisions |
| Money checks are pending for the first two hours after execution, until the system confirms. Each month has four exceptions and one explained item; past months have all five explained, because they are signed off | Pending comes from time, not from picking "the newest nine". Signed-off months must have nothing open |
| Every number is counted in `lib/metrics.ts` and served by `lib/data.ts`: audit summaries for every period, agent stats, per-type limits and track records, limit suggestion evidence, policy stats, customer totals, review card context, and the sidebar Audits count. The old typed tables (`agentStats`, `limitRows`, `trackRecords`, `auditPeriods`, policy `stats`, `CUSTOMER_TOTAL`, the 6,900 and 1,280 constants) are deleted | A1.2. If a number cannot be counted, it does not exist |
| Only stored facts remain authored: sign-offs with their hashes, the showcase stories (Dana Whitfield's timeline and the nine waiting actions), and narrative lines such as "Grace Liu placed her 9th order" | These are records, not metrics |
| `scripts/check-numbers.ts` runs before `next build`. It recounts every headline from the raw records with its own code, not `lib/metrics.ts`, and compares it with what the screens get: 7,133 checks. It also fails on dollar amounts or comma-grouped counts typed into component copy | A1.3. Verified by injecting the A1.4 bug (pending counted as matched): the build failed and named both wrong numbers |
| Money and customer check tables group by status: Exceptions, Pending, Explained, Matched; and Flagged, Pending, Explained, Passed. The status chip and the group always agree. Explained items carry their check name but never the red check color | A1.4. The old table grouped by check type, which put pending items under Matched |
| Exception counts in the banner, the tab counts, and the metric cards come from one `summarizeAudit` call after the viewer's explanations are applied | A1.4. One count, so the three places can never disagree |
| Long groups show 50 rows, then "Show 200 more of N" | 1,271 matched rows in one table would slow the page. Grouping keeps exceptions first, where they matter |
| The customer pool has 2,600 names; one in ten is a regular picked eight times as often. 570 customers (24%) have rich histories: four or more decisions, two or more agents, conversations, and commitments | A1.5 asks for about 10%. Regulars arise from the weighting, not from hand-written stories |
| The limit suggestion copy is built from its evidence: "You approved 380 of 390 refunds in that range ... without changes, and 4 had a bad outcome." The old copy said "none had a bad outcome" as a fixed string | Typed claims are numbers too |
| Generated activity happens between 7:00 and 22:00 workspace time | A 3 AM support conversation reads as fake |
| The 50 most recent customers are prerendered and the rest render on first visit. The command menu shows five recent customers until you type, then the best 20 matches | Prerendering 2,331 pages would slow every deploy, and cmdk slows with thousands of items |
| Cost: the record builds on load in about 150ms. Production loads stay under 1 second (Approvals 476ms, Decisions 404ms, Audits 564ms, a cold customer page 980ms then 76ms) | Within the BRIEF bar. If it grows, the generator moves to build time as static JSON |

## 18. New logo (owner direction, Oct 19, 2026)

| Decision | Reason |
|---|---|
| The monoline raven is replaced by the owner's folded ribbon mark, with "Warg" set to its right in Hanken Grotesk semibold, tight tracking (`WargLogo`, sizes sm 16, md 22, lg 32 for the mark height) | Owner direction. The wordmark keeps the product typeface so the lockup matches the interface |
| Touch up: cropped tight with a 2% margin, edges smoothed at 2x (light blur on the alpha, then a tightened ramp), stray half-transparent specks removed, solid areas fully opaque. Saved as `public/brand/warg-mark.png` at 384 x 270 | The supplied file had stair-stepped edges and speckle around the shape |
| Dark mode uses `warg-mark-dark.png`: the near-black body lifted toward slate, with the blue and green light untouched. The component swaps the two by theme | The original body disappears on the dark panel |
| The mark is the one place with its own lighting and color, an exception to the no-gradient rule, like person avatars | It is a brand asset, not interface styling. Everything around it stays on tokens |
| Tiles behind the mark are removed (tour welcome, onboarding preview). The mark sits on the surface at 36px in the welcome dialog, 17px in the workspace switcher | A dark tile hid the dark body and boxed in a shape that is meant to float |
| App icon and Apple touch icon: the dark variant on a rounded ink tile | Reads in both light and dark browser chrome |

## 19. ADDENDUM-02 A2: consistency (Oct 19, 2026)

| Decision | Reason |
|---|---|
| Customer checks read as neutral names: Promise follow-through, Required terms, Forbidden statements, Human handoff, Repeat contact, Fair treatment. Only labels change; rule ids stay | A2.6. "Flagged: Promise follow-through" reads naturally, where "Passed: Forbidden statement" did not |
| Money rule: exact amounts always show cents. A rounded summary total uses `SHORT_MONEY` ($1.6M, $412.9K, one decimal), with the exact amount in a tooltip on the value. Under $1,000 a total is exact. The customer page's money cards are now all exact | A2.7. The Audits money total was the only rounded figure, and it sat next to exact cells. The customer card mixed exact and rounded in one card |
| One `DatePicker` and one `DateRangePicker` in `components/ui/date-picker.tsx`: a popover calendar on our tokens, with arrow-key day movement, disabled days outside `min` and `max`, and range shading. Dates are "YYYY-MM-DD" strings | A2.8. Native date inputs look different in every browser and ignore our theme. Plain strings mean no time zone can move a day |
| Delegation's Start and End become one Dates range field. An end before the start is impossible, so that error is gone | A range is one decision, not two |
| The Audits period select works: This month, Last month (September, signed off), Last 3 months, Custom range. Custom range opens the calendar with month presets. Every count on the page is scoped to the selection; sign-off is offered only for the open month | The old select only showed a toast. Scoping uses the same record filters as everything else |
| Decisions shows empty cells as one dash in `ink-tertiary`, announced as "None". The drawer title stays on one line and truncates with a title attribute; Export record moved into the more menu | A2.9 |

## 20. ADDENDUM-02 A3 to A5: approvals layout, first launch, phone (Oct 20, 2026)

| Decision | Reason |
|---|---|
| Queue rows put the amount right-aligned on the first line in medium weight, and the title drops the same amount ("Refund to Grace Liu  $2,000.00"). Rows grow to three lines when markers apply | A3.10. The amount was the first thing to truncate, and it is what a reviewer scans for |
| Markers are computed: "Over limit by $1,500.00" from the agent's limit for that type, "New customer" when no earlier decision exists for that customer, and "Times out soon" under 30 minutes, which replaces the wait time on the second line | A3.12. Lena Ford is now genuinely new on the record, so the marker has a real case |
| Review card order: strip, the action as a title with its markers, Why this needs you, If approved (with the time-out), then Details, the agent's reasoning, the customer, evidence, and track record | A3.11. At 1440 x 900 the decision-making half sits above the floating bar |
| The tour opens alone. Guided setup opens after the tour closes, finished or skipped, and only while setup is incomplete. Sign-up no longer opens setup directly | A4.13. Verified by script: no setup panel during the tour, setup present after "Explore on my own" |
| Below 768px: the queue takes the full width, the review is full screen with a back control, and the decision bar is fixed to the bottom edge at full width | A5.14 |
| `HeaderActions` collapses header actions into one menu button below 768px. Tabs scroll sideways without a scrollbar, with a 40px fade on the clipped edge (a CSS mask) | A5.15. The fade is a mask, not a painted gradient, and the addendum asks for it |
| Metric cards stack their sub-cards in one column on phones and wrap labels instead of truncating. Banners wrap their actions onto a second line | A5.16. The limit suggestion was squeezed to one word per line |

## 21. ADDENDUM-02 A6: onboarding feature carousel (Oct 20, 2026)

| Decision | Reason |
|---|---|
| `FeatureCarousel` replaces the right panel on sign up, sign in, and verify. Profile setup keeps its live workspace preview in the old frame, now `components/auth/showcase.tsx` | A6. The layout is a server component, so it checks for optional `public/onboarding/slide-N.jpg` photos with `fs` and passes the result in. Client components import the shared frame from its own file so `fs` never reaches the browser |
| Six slide colors are tokens. Sage is `#56654C`, not `#59684F`: at 80% opacity the supporting line measured 4.39:1 on `#59684F` and 4.56:1 on `#56654C`. Every other pair passed as given (headlines 5.8 to 16.6:1, lines 4.96 to 10.9:1) | A6 asks for AA on every background, and to check each one |
| Grain is one 128px grayscale tile, 16KB, at 4% opacity on every slide | A heavier tile would cost more than the texture is worth |
| Slides are real components in preview mode: the real `ReviewCard` for Grace Liu's refund (`preview` makes it inert), Dana Whitfield's real timeline, `MetricCard`, `Banner`, the new `LineChart`, `ToastView`, `Kbd`, `Avatar`, `AgentAvatar`, `BrandLogo`. Illustrative figures live in `lib/mock/onboarding-slides.ts` and are served through `lib/data.ts` | A6 build notes. Nothing is a screenshot, so slides stay sharp and follow product changes |
| Mockups render under `data-theme="light"` in both app themes, carry the dialog shadow, and bleed off the panel's right and bottom edges. The controls sit on a band of the slide color, so cards pass beneath them to the edge | A6 layout |
| Timeline events get an optional 2px vendor color rule (`--vendor-decagon`, `--vendor-sierra`, `--vendor-intercom`, `--vendor-in_house`) | A6 slide 2, and B3.27 reuses it on the customer page |
| Auto-advance every 7 seconds, paused on hover, focus inside, and typing anywhere in the form (resumes 3 seconds after the last key), with a pause and play button. Arrows move slides with focus inside; a 40px horizontal swipe on touch. Reduced motion: no auto-advance, instant switch. Always starts on slide 1 | A6 motion. Verified by script: advanced from 1 to 2 after 7.6 seconds, held while typing for 8 seconds, held on slide 1 under reduced motion, hidden below 1024px |
| Transition: backgrounds crossfade 400ms, the mockup fades in and rises 8px. No sliding track, bounce, or progress fill | A6 |
| Segments are 24 x 3, 6px apart, active solid and others at 30%, with the active slide's name in 13px. The name, not the segment's opacity, carries the state for people who cannot see the difference | The 30% segments are below 3:1 on light slides, so state must not depend on them |
| Between 1024 and 1279px the headline drops to 28/34 and mockups scale to 85%; below 1024px the carousel is hidden | A6 responsive |

## 22. ADDENDUM-02 B1: approvals (Oct 20, 2026)

| Decision | Reason |
|---|---|
| Similar past decisions: same agent and type, decided by a person in 90 days, and for money within 40% of the amount. One summary line counts the whole band ("You approved 680 of 784 refunds like this in 90 days. 17 had bad outcomes."), then the five closest cases link to their records | B1.17. The band is wide enough to mean something and narrow enough to be "like this". The line states the real ratio rather than a flattering one |
| Ask the agent is a fourth decision, Ask (Q). The question is stored, the item shows "Waiting for agent" in the queue and the card, and the reply arrives about 6 seconds later in the demo ("Agent replied"). A person can still decide while it waits | B1.18. Parking must not block a reviewer who already knows the answer |
| The escalation line sits under the time-out: "If no one decides by 6:24 PM, this goes to Priya Raman." The target is the policy's `escalateTo`, or the operations lead when that is the assignee | B1.19 |
| Approve similar: when the item is a money action within 2 times the agent's limit for a long-term customer (a year or more), Warg offers the other waiting items that match, with a confirm dialog listing each one and its customer-since year. Three small refunds from long-term customers joined the queue so the case is real (12 waiting) | B1.20. A bulk suggestion has to state its rule, and long-term is a stored fact on the customer |
| Each safer option states its effect, computed from a stored before and after in the option's own measure: cash outflow, discount, commitment this month, reach today, or credit ("Your cash outflow drops 75%.") | B1.21 |
| `ConfirmDialog` renders a rich body in a div | A list inside a paragraph is invalid HTML and React flags it |

## 23. ADDENDUM-02 B2: proving the learning loop (Oct 20, 2026)

| Decision | Reason |
|---|---|
| The support agent's history is stored as facts and the record is generated under them: refund limit $300.00 until Sep 7, $500.00 after; model changed Oct 2 with refund amounts drifting up; the limit tightened to $250.00 until 50 clean decisions, then restored. The restore time is the 50th clean decision, counted in decision order during the build (Mon, Oct 5) | B2.22, B2.23. A chart drawn on typed points would contradict the record under it |
| After the restore, refunds within $500.00 that people had approved become policy decisions, and the few people had rejected are moved above $500.00. The number check proves it: exactly 50 clean decisions before the restore and none within the limit sent to people after | Otherwise the record would show a person deciding something the policy would have decided |
| Weekly autonomy is policy-decided over all decided actions in each of the last 12 weeks. Markers show the event's own date in the legend and sit on its week | B2.22 |
| The model change banner states the counted change in refund amounts (30%, not the addendum's sample 38%) and the recovery ("Restored Mon, Oct 5 after 50 clean decisions."), or progress ("12 of 50 so far.") while it lasts | B2.23. The sentence follows the addendum; the numbers follow the record |
| Time saved this week = actions decided by policy in 7 days times `MINUTES_PER_REVIEW` (3), with the assumption stated beside every figure. It sits in the Approvals header and on each agent page | B2.24. A time estimate must say what it assumes |
| The agent page's period select (7, 30, 90 days) recounts every metric and limit row for that period. It used to multiply 30-day numbers by a scale factor | Found while building B2. A1 forbids derived guesses |
| Agents list: a 12-week trend line (green rising, amber falling) and a waiting count that links to Approvals filtered to that agent (`/approvals?agent=`) | B2.25. Approved unchanged hides below 1536px so agent names stop truncating |

## 24. ADDENDUM-02 B3: policies, customers, decisions (Oct 20, 2026)

| Decision | Reason |
|---|---|
| `lib/policy-eval.ts` holds how a policy decides: rules top to bottom, first full match wins, no match approves automatically. The impact preview, the test box, and the warnings all use it | B3.26. One evaluator, so the preview, the test, and the warning can never disagree |
| Impact preview runs the steps on the right over the last 30 days of decisions the policy covers (its action types, from its agents) and shows each count next to what actually happened ("+149 against today") | B3.26. A draft is judged against reality, not in a vacuum |
| The test box takes a recent action or a described one (only the fields the policy tests) and says which step decides and why, in sentences. A test never reaches an agent or a system | B3.26 |
| Warnings: unreachable when every action matching a step also matches an earlier one (implication on the same field), overlap when two steps can both match with different outcomes. The published refunds policy really had one: "over $5,000.00, block" sat after "over $500.00, send to Support leads" and could never run | B3.26. The warning found a real bug in the seed policy, so it stays visible until someone reorders it |
| Facts a policy cannot read from a past decision (discount rate, audience size) stay empty and never match | An unknown never pretends to be true |
| Customer page: a net money card (refunds, credits, goodwill, after reversals; discounts count as credits), a one-paragraph summary written from the record with no pronouns, an Open items panel above the timeline (overdue promises first, flags, waiting actions) with buttons to act, and a vendor color rule on agent events | B3.27. The summary names the customer instead of guessing pronouns |
| Decisions: a summary strip for whatever is filtered (count, money moved in the short form with the exact amount on hover, share decided by policy, median time a person took) and a "Decided in" column ("Instant" for policy) | B3.28 |

## 25. ADDENDUM-02 B4: audits (Oct 20, 2026)

| Decision | Reason |
|---|---|
| Auditor link: "Share with an auditor" on a report creates a read-only link to that one period, valid until a chosen date (design system date picker, 14 days by default). `/share/audit/[token]` renders the report without the app shell, sign-off, or sharing, under a banner naming the auditor and the end date. Every open is logged; admins see each link with its view count, last view, Copy link, and Revoke on the report | B4.29. In the demo, links and views live in the browser's store, so they work in one browser. A real build signs the token on the server |
| Evidence pack: one PDF per exception from the money check drawer, with the exception and its control, the decision and reason, the approval chain from the record's timeline, the policy version in force, the system record with both amounts and recipients, the resolution, and the record hash | B4.30 |
| Two-person sign-off: the preparer chooses who signs (anyone but themselves and auditors) and prepares the report; that person signs it, and in the demo they do so 5 seconds later. Past months record Leah Novak as preparer and Priya Raman as signer; both appear on the report | B4.31. The preparer can never be the signer, so the button names the other person |
| Controls: every money check type and customer rule maps to an internal control (FIN-01 to FIN-06, CX-01 to CX-06). The id shows in a Control column on both check tables (full name on hover), in the money check drawer, and in evidence packs. Settings, Workspace, Controls edits the ids and names | B4.32 |

## 26. ADDENDUM-02 B5: platform (Oct 20, 2026)

| Decision | Reason |
|---|---|
| Notifications inbox at `/notifications`: built from the record and the session, newest first: approvals assigned to you, items timing out within 30 minutes, agent replies, the audit items blocking sign-off, auditor views, and stored updates. An older notification about the same item is dropped. Each row links and marks itself read; each can be marked read alone; Mark all as read clears the rest. The sidebar count and popover use the same list | B5.33. One list, so the count, popover, and page agree |
| Pause agents lives in the workspace menu: every agent, or one action type, with a required reason. A rejected-tone banner shows on every screen with who, when, and why. Held items cannot be approved or changed (the bar says "Held"); reject and ask still work. Resume asks why it is safe. Both land on the activity log | B5.34 |
| Settings, Connections, Health: each connection with its status, last event, and events today, counted from the record (agent vendors from their agents' actions and conversations, payment and commerce systems from money checks). The one error is a stored fact (NetSuite's expired token) with a plain explanation and the fix | B5.35 |
| `SlackPreview` shows how an approval reads in Slack, with the agent, the action, why it waits, a reason field, Approve, Reject, and Open in Warg. It is in Notification settings and in a "How this looks in Slack" disclosure on every approval | B5.36 |
| Demo mode: Shift+D three times within 1.5 seconds opens a hidden menu to reset all data, play a three-minute story (a waiting refund, a decision, the customer page, an audit exception resolved, a limit raised, then a closing line), or switch to a brand new workspace. The story navigates and acts on its own, with a caption at the top, pause, next, and stop | B5.38. The caption sits at the top so it never covers the decision bar |
| A small clock hook (`useNow`) drives demo timers such as agent replies, so nothing reads the time during render | React's purity rule, and no hydration mismatch |

## 27. ADDENDUM-02 Part C: what a real customer will ask for (Oct 20, 2026)

| Decision | Reason |
|---|---|
| Watch only (C1): a workspace switch in Settings, General, and a per-agent switch on the agent's Settings tab, with a "Watching only" chip on the agent list and page. The Shadow report (`/shadow`, linked from Agents) runs each action in the chosen days through the published policy that covers it and shows what Warg would have decided automatically, sent to people, and blocked, the money it would have held, and approver hours saved, overall and by agent. It exports a PDF | C1. It uses the same evaluator as the policy editor, so the sales proof and the product can never disagree |
| Approval authority (C2): defaults per person in `lib/mock/authority.ts`, editable in Settings, Workspace, Approval authority. The generator only lets someone approve within their authority and otherwise routes up the chain (Maya Chen, Jonah Weiss, Priya Raman); the number check proves nobody exceeded it. The review card says when an item is above the assignee's authority ("Needs someone with authority over $15,000.00 ... routes up to Priya Raman", the Brightline discount), and every person's approval carries an "Authority check passed" line in the record's timeline | C2. Maya's authority is $2,000.00, so her approval of Dana Whitfield's $2,000.00 refund stays true |
| Admin activity log (C3): Settings, Workspace, Activity. Stored history (policy versions, the Sep 7 limit raise, the model change protection, sign-offs) plus every change made in the session, logged by the store itself: policy published, limit changed, agent paused or resumed or connected, member invited, delegation set, auditor link created or revoked, control mapping, watch only, authority, and pause all. Each shows who, when, before and after, and from where; filter by kind and person; export CSV | C3. Logging lives in the store actions, so no screen can forget it |
| A brand new workspace (C4), switched from demo mode: Approvals, Decisions, Customers, Policies, and Audits show empty states that say what will appear and link to the step that makes it appear; Agents shows the one connected agent with no history. Sidebar counts, the inbox, and Watching follow | C4 |
| Send a test action (C5): a sheet on each agent page to build a sample action (type, amount, customer, tenure) and see the outcome and why, from the same policy evaluator plus the agent's limit. Sent tests appear first in the agent's Decisions tab labeled Test and "Not sent". They live only in the session store, so they never reach audits or metrics | C5 |
| Value report (C6): Settings, General. Last full month and since joining: actions handled, share decided automatically, approver hours saved, money matched, exceptions caught, and promises kept, counted from the record, with a one-page PDF | C6 |
| `formatMoneyShort` builds "$829K" by hand | Node and browsers disagree on Intl's compact output ("$829.0K"), which caused a hydration mismatch on the shadow report |

## 28. Typeface: Inter (owner direction, Oct 20, 2026)

This overrides every font reference in BRIEF.md, ADDENDUM-01, and ADDENDUM-02, including the A6 carousel headlines.

| Role | Token | Size / line | Weight | Tracking |
|---|---|---|---|---|
| Auth and carousel headline | `text-auth` | 32 / 38 | 600 | -0.025em |
| Greeting and empty-state headline | `text-greeting` | 26 / 32 | 600 | -0.022em |
| Detail title | `text-title` | 18 / 26 | 600 (`font-semibold`) | -0.014em |
| Page title in the header row | `text-heading` | 15 / 22 | 550 (`font-medium`) | -0.01em |
| Section title | `text-heading` | 15 / 22 | 600 (`font-semibold`) | -0.01em |
| Body, rows, controls | `text-body` | 14 / 20 | 400 | -0.006em |
| Secondary | `text-small` | 13 / 18 | 400 | |
| Labels and table headers | `text-label` | 12.5 / 16 | 450 | |
| Metric value | `text-metric` | 22 / 28 | 550 | -0.02em |
| Key caps | `text-micro` | 11 / 14 | 550 | |

| Decision | Reason |
|---|---|
| Inter Variable with optical sizing (`@fontsource-variable/inter/opsz.css`, `font-optical-sizing: auto`), so headlines switch to Inter Display on their own. Hanken Grotesk and Newsreader are uninstalled; IBM Plex Mono stays for record IDs and hashes | Owner direction |
| `cv11`, `ss01`, and `calt` on globally; `tabular-nums` on every table plus the existing `tabular` utility on money, counts, and times | Owner direction |
| `font-medium` is 550 and `font-semibold` 600 across the theme, so existing classes land on the new weights without per-component overrides | One change in the theme instead of hundreds in components |
| No serif anywhere: sign in and sign up titles, greetings, empty-state headlines, the carousel, the tour, and the audit report title now use Inter Display at 600 | Owner direction |
| Checked after the switch by measuring, not screenshots: truncated text on eight main screens went from 19 to 17 elements, and control heights are unchanged (fixed by size tokens) | The owner asked for no screenshots unless requested |

## 29. Sign-in visual, agent glyphs, and writing rules in plain words (owner direction, Oct 20, 2026)

| Decision | Reason |
|---|---|
| The carousel keeps its six messages and controls. Each slide is one real product window (title bar, then the product's own data and parts at their real sizes: queue rows with markers, Dana Whitfield's timeline with vendor rules, October's audit groups, the support agent's autonomy chart and limits, the refunds policy flow, and a Slack thread), on one petrol background. Every window has the same width and anchor under the headline and runs off the bottom; one accent card sits over its top right corner; the Approvals decision bar floats at the bottom of the canvas as it does in the product. No placeholder bars | The first redesign used small floating cards and grey placeholder bars, which read as broken and cheap. Real windows at real scale look like the product, and showing one focused screen per slide keeps the rest private |
| Agent glyphs sit at about 45% of their tile (8px in 16, 10px in 20, 12px in 24 and 28, 14px in 32), with a slightly heavier stroke below 32px | At 60% the glyph filled small tiles and looked oversized in the sidebar and queue |
| Write a rule: in the policy editor, a person types a rule ("Refunds over $1,000 from customers under a year go to the Controller") and sees the exact steps it becomes before adding them. `lib/rule-parser.ts` is deterministic: amounts (including "2k"), discount rates, audience sizes, customer tenure ("new customers", "under a year"), repeat contacts, and systems; outcomes block, approve, safer version, flag, and route to a known team. Words it cannot use are listed as "not understood, so left out", and a rule without an outcome cannot be added. Steps join the end of the policy, and the warnings, sentence, and impact preview update at once | A free-text box that silently guesses would undermine a control product. Showing the parse first keeps the person in charge, and the unreachable and overlap warnings catch a rule placed in the wrong order |
| Light `--approved-solid` moves from `#2e8a55` to `#2c8552`, and filled Approve buttons use dark text in dark mode | White 13px text measured 4.3:1 on the old green; it is 4.58:1 now |
| The sign-in slides are short product demos with three guarantees. One clock: the carousel keeps a single clock per slide, the demo reads its cues from it, the active dash fills with it, and the slide advances when its demo and a short rest are done (set per slide). Hover, focus, and typing hold the finished slide; the pause button stops the clock and the demo with it. Whole windows: each window fills the stage with every edge and corner in view, scales down instead of being cut on short screens, and its lists show only whole rows. Input, then output: nothing on a slide moves on its own. Every change follows a visible key press, click, or typing, and lands right after it. Approvals: A opens the prefilled reason, Enter confirms, the keystrokes show like a screen recording, the row leaves and the queue moves up, twice. Customers: the pointer presses Show on the overdue banner, and the promise's row lights up with its details beside it. Audits: hovering an exception shows Resolve, the press opens a note, the note is typed, and Resolve exception settles it and the count drops. Learning: the suggestion is already on the limit row with its evidence; one press and the limit itself rolls from $500.00 to $1,000.00. Policies: a rule is typed, Add steps turns it into steps with the editor's parser, and the 30-day forecast moves with the same press (14 more refunds go to a person). Slack: a reason is typed, Approve is pressed, the form becomes the decision, and Warg replies in the thread; the thread is anchored to the top so nothing above the change moves. Slide lengths follow their demos (4.6 to 7 seconds). No corner pop-ups. Transform and opacity only, ease-in-out for the pointer, ease-out for entrances, nothing loops, and reduced motion shows each finished state with no pointer and no auto-advance. The skills folders installed with `npx skills add emilkowalski/skill` stay local and are git-ignored | The first demos repeated one pattern, ended every slide with the same corner notification, cut windows at the stage edges, and ran on timers unrelated to the slide's own timer. A shared clock with a visible progress bar makes the pacing legible, whole windows look finished, and a different kind of interaction per slide keeps six slides interesting. Motion without a visible cause (events arriving, checks settling, a line drawing itself) read as flicker, so every change now answers an input |

## 30. Landing page at / (warg-landing-pack, owner direction, Oct 20, 2026)

The pack in `docs/landing/` governs the landing page only. The product keeps its own rules (no middle dots, no arrows in buttons, no loops, no gradients); on the landing page the pack's rules apply, as the owner directed.

| Decision | Reason |
|---|---|
| `/` is the marketing page (`app/(marketing)`), with its own layout and `landing.css` (pack tokens, motion primitives, header). The old `/` redirect to Approvals is gone; no app link pointed at `/` | The page is the front door for the free audit and demos. The app keeps its routes |
| The reference code was moved in, not rewritten: timeline engine, scripted pointer, camera, panel, primitives, header, logo moment, cue scripts. Changes: strict index checks, `next/link`, the real `WargLogo`, panel colors as CSS tokens, the pointer outline from a token | The pack asked to adapt, not rewrite. Its engine already handles SSR final states, in-view start, tab pause, the hero loop and reduced motion |
| All copy lives in `content/landing.ts`; every figure a window shows lives in `lib/mock/landing.ts`. The Audits window's money and customer counts come from the dashboard's own record on the server (`lib/landing-figures.ts`): 1,280 money actions and 3,592 customer actions, not the pack's 6,900 | The pack says one source of truth and to follow the dashboard's numbers when they differ. Keeping figures out of components also keeps the number check meaningful |
| The landing story (Priya Raman as Head of Support Operations, Marcus Chen, Chat agent on Intercom Fin, Returns agent built in-house, the $150 limit) is the pack's own and stays on the landing page | It is one consistent marketing story across the hero and six features, separate from the demo workspace |
| Libraries: `@number-flow/react` for numbers changed by an action, `simple-icons` for Stripe, Shopify, Zendesk and Intercom; Decagon, Sierra, Salesforce and Slack are wordmarks because simple-icons has no mark for them. No `motion` library: CSS transitions and the Web Animations API cover every effect | Never invent a logo; keep the bundle small |
| Running glyph: the app's ring spinner, not Cursor's hexagon | The pack's recommendation, so the landing page and the product match |
| Logo moment: a left-to-right clip-path wipe with a 4px settle, once on first scroll | Warg's mark is a filled shape, not a single stroke, so a stroke draw does not fit |
| Help and Status were removed from the Resources menu | Their URLs were placeholders. Several linked pages (product pages, pricing, demo, docs, careers) do not exist yet and return 404 until they are built |
| Testimonials and Recent highlights render nothing (empty `content/testimonials.ts`, `content/posts.ts`). The team photo slot is a plain tile with a production warning until a real photo exists | No invented quotes, names or photos |
| Changed after comparing against the Cursor frames: feature windows now bleed about 20px off the far edge instead of hiding their own content; the half empty Agents, Customers and Slack windows gained real context from the same story (totals and one set of rules, a customer summary, an earlier automatic approval); the landing imports UI parts directly instead of through the `components/ui` barrel, which had pulled cmdk, sonner and virtuoso into the page | The windows read as complete products at the panel edge, and the landing page loads about 245KB gzip of JavaScript in total, roughly 90KB of it the landing page itself |
| QA evidence is in `landing-qa/`: full-page screens at 1440, 1280, 1024, 768 and 390 in light and dark, and side-by-side frames for the hero, the Money output reveal and the Product dropdown. Measured: CLS 0.006 over six seconds; with JavaScript off every final state and all text render; copy check, lint and build pass. Not run here: the video recording and `motion-report.py` (no ffmpeg on this machine) and Lighthouse | The definition of done in `07-QA.md`, with what could not be checked said plainly |

## 31. Landing page, second pass: closer to cursor.com, fiercer demos, Download and Contact (owner direction, Oct 20, 2026)

| Decision | Reason |
|---|---|
| Studied cursor.com live. Its stack: Next.js and Tailwind with theme tokens, `next/font` font variables, native scrolling (no Lenis, no scroll hijacking), a 56px header on a three column grid, and nav items that are a real link plus a separate caret button. We match all of it: native scroll, 56px header, link plus caret button, the caret sitting in the link's padding so spacing never moves | The owner asked to replicate Cursor's navbar and scrolling with their tech stack. Native scroll is what Cursor ships |
| Each feature is now one card like Cursor's: `--landing-card` background, 17.5px padding, the painted panel two thirds and the text one third, vertically centered, sides alternating. Windows sit 48px in from the panel's top and left and run off its right and bottom | Measured from cursor.com, where every feature block is a 715px card with a 680px panel |
| Header actions are Sign up, Contact and Download. Enterprise replaces Customers in the nav and goes to Contact | Owner direction, and Cursor's own order (text link, outlined pill, filled pill) |
| `/download` is a coming soon page in the shape of Cursor's: the app icon, "Warg for Mac is coming soon", then one card per surface (Desktop and Mobile coming soon, Web and Slack working today) with the product on a painted panel. `/contact` is a short form beside two other paths (free audit, security review) | Owner direction. The form is not connected to an inbox or CRM yet: it confirms on the page only and must be wired before real traffic |
| The logo lockup is larger and the wordmark is set in Geist (the `geist` package, loaded with `next/font` as `--font-geist-sans`, exposed as `font-wordmark`). Sizes: sm 22px mark with a 21px wordmark (was 20 and 14), md 30 and 29, lg 44 and 42, tracking -0.035em. This applies everywhere the lockup appears, in the app too | The wordmark was tiny next to the mark |
| A different person acts in each demo, each with their own pointer color: Priya (hero, policies), Marcus (approvals, customers), Daniel (money), Maya (Slack, shadow mode), Leah (audits, now signed by the Controller) | The owner asked for not always Priya; a team at work reads truer |
| The demos are longer and do more, and every result follows an input: Approvals reads 38 past decisions with a scan line, lands the evidence, then the raised limit drops November's forecast bar; Agents zooms to a waiting credit and shows it decided; Money counts matches, catches the double refund, then Daniel opens the case and reverses the second charge; Customers routes the slipped promise and Marcus types an update that lands in Dana's history; Slack gets Warg's thread reply; camera zooms go to 1.2 to 1.24 | The owner asked for fiercer, more effective motion. The pack's 1.18 camera cap was raised on the owner's direction |
| Two new feature cards from the real product: Rules in plain English (a typed rule parsed by `lib/rule-parser.ts`, the forecast from the dashboard's own `policyImpact`, 1,574 to 1,560 decided by policy) and Shadow mode (September from the dashboard's `shadowReport`: 3,228 replayed, 2,648 on its own, 580 to a person, 132 hours) | To fill the page with what Warg actually does, not with invented claims |
| Built for how you buy: three tall cards in Cursor's frontier style, each a small working window on a painted panel (systems connecting and a first report, a vendor picker that moves every two seconds, an agent's code calling Warg with the response streaming). A Changelog row lists real product updates from this build. The team block is words only; the empty photo tile is gone | The owner found the old card pictures weak, and an empty photo slot looked unfinished |
| Measured on a production build: CLS 0.006, about 255KB of JavaScript gzip in total on `/`, every final state and all text present with JavaScript off. Lint, build, number check and copy check pass | |

## 32. Landing page, third pass: product-faithful cards, replay, mobile, shadow wording (owner direction, Oct 20, 2026)

| Decision | Reason |
|---|---|
| "Start in shadow" is built from the app's Integrations screen (same rows: 32px brand tile, name, "Route ... through Warg", Connect button or a green Connected status) with Priya connecting three sources, then a shadow replay of 90 days. "Works with every vendor" is the app's Connect agent wizard, first step: the step rail and the source list with radio buttons, the selection moving every two seconds | The owner asked for the animated cards to look like the product. These are the product's own screens |
| A demo that leaves the screen completely rewinds while unseen and plays again from the start when it comes back. The hero keeps looping | The owner wants to see a demo again after scrolling past it. Rewinding only when fully off screen means nobody sees it jump |
| Demos start when their panel is 40% visible, not their frame. The pointer now shows on phones too, and the camera holds still below 900px | On a phone the frame is wider than the screen and cropped, so its visible share never reached 40% and nothing played. Without a pointer, changes on a phone had no visible cause; the camera would have zoomed toward parts that are cropped away |
| "Audit" is gone from the landing page: Run Warg in shadow, Start in shadow, money checks, Reports, "Month-end, already written." The windows say Reports where the app's sidebar still says Audits | The owner wants it to read as an AI product, not a compliance tool. The app's own nav keeps its name until the owner decides otherwise |

## 33. Landing demos you can play with (owner direction, Oct 20, 2026)

| Decision | Reason |
|---|---|
| Every control the pointer presses is a real control the visitor can press: Approve (hero, Agents, Slack), Raise to $300, Open case and Reverse, Reply to Dana and Send, the rule input and Publish, Turn on Warg, Sign off, each Connect on the Integrations card, and any source in the Connect agent wizard | Cursor's demos are its real product UI and visitors can use them while they play. Ours should be the product too, not a video |
| The first press hands the demo to the visitor: the pointer steps out, the camera stops, and the script plays on from that moment by itself until the next thing a person would do, where it waits for the visitor. Script cues a person causes are marked `input` in `scripts.ts`; `useCueTimeline` gained `act(id)` and `visitor` | The visitor can interrupt at any moment and the story still makes sense: their click causes the result, and nothing later happens without them |
| Only the next pending step can be pressed (Connect works in order, Reverse only after the case is open). A press on anything else does nothing | The story stays in order, so no result appears before its cause |
| Leaving the screen still rewinds the demo, and it goes back to playing on its own | A visitor who comes back sees the full demo again |
| Controls get a real hover and press (`[data-live]`), with mouse and touch only; the mockup stays described to assistive tech by its label and its controls stay out of the tab order | Keyboard and screen reader users get the description; pointer users get the product |

## 34. Landing windows are the real product (owner direction, Oct 20, 2026)

| Decision | Reason |
|---|---|
| Every landing window except Slack runs the real Warg app in a frame, so it is exactly the product. The hero shows the full app with its sidebar, walks a looping tour with no camera, and is the only window a visitor can use: any click, scroll or key inside it stops the tour. Feature windows show one real screen each without the sidebar (`html[data-bare]`, set only inside a landing frame), play their tour with the camera once per visit, and take no input. The drawn feature mockups were removed | The owner asked for the windows to be the actual product, the hero alone interactive, and the rest animated with zoom |
| Inside a landing frame the app keeps a fresh private demo (nothing read from or saved to this browser's demo), and focusing or scrolling only moves the app's own panels, never the page. The real app at its own routes is unchanged | Playing on the landing page must never change the visitor's own demo or jump the page |
| The Slack feature window is a drawing of Slack itself (it is Slack's screen, not Warg's): the aubergine sidebar with Fieldstone's channels and direct messages, #support-approvals with its header and composer, and Warg's message as an app post. The request arrives highlighted for @Maya, the camera moves in, Maya presses Approve, the buttons become "Approved by Maya Chen" with a thread reply, then the camera moves to a terminal where an in-house agent calls Warg before acting. Slack's colors live as `--slack-*` tokens in landing.css and are used only here | The owner asked for a recreated Slack screen with zoom |
| Under 900px every window keeps its desktop layout and is scaled down as a whole to fit its panel; nothing takes touches, so the page scrolls normally | The owner asked for the same components, smaller, animated, not interactive on phones |

## 35. Landing windows shown as a web app, at desktop size, with no blank or flash (owner direction, Oct 20, 2026)

| Decision | Reason |
|---|---|
| Every product window is a browser window (address bar `app.warg.ai/...`), not a desktop app | Warg is a web app; the landing page should show it that way for now |
| Each screen is laid out at a real desktop width (1280px for features, the app's own desktop breakpoint; 1360px for the hero) and scaled down to fit its window, instead of being squeezed into 800px | At 800px the pages switched to cramped and narrow layouts. Scaled down, every screen looks exactly as it does on a laptop; the camera zooms (now about 1.4) do the reading |
| Each window shows a screenshot of its own screen at once (`public/landing/screens/<tour>-light.webp` and `-dark.webp`, captured from the app at the same size), and the live app fades in over it only once it has loaded, its fonts are in and its layout has settled. Feature apps load lazily | The windows started blank and then popped. Now nothing is ever empty and nothing jumps. If a screen changes in the app, recapture its two screenshots |
| Built for how you buy was redesigned: equal text heights so the pictures line up, a 420px painted panel per card, and one real-size product piece centered on it (Shadow mode connecting three sources and replaying 90 days, the agent source picker, the agent code calling Warg) instead of cramped full windows that were cut off | The cards looked cramped, misaligned and clipped |
| Inside a landing window the app hides every scrollbar and text selection (panels still scroll with the wheel and in tours), and never leaves itself: new tabs, downloads, external links, popups and the sign-in pages do nothing there. Animations keep running | The windows should feel like a product shot, not a page inside a page |
| More room between sections (88px) and between feature cards (96px) | The page felt cramped |

## 36. Landing motion audit (owner direction, Oct 20, 2026)

| Decision | Reason |
|---|---|
| Pointer name tags use fixed deep colors per person (`--cursor-*` in landing.css), each 5.9:1 or better against the white name, in both themes | Some tags used theme colors that turned light in dark mode, so the white name did not read |
| The camera is a pan between shots, not zoom in and out per step: each step names a shot (a region at a zoom, or the wide shot), camera and pointer move together as one gesture, 950ms on a soft ease-in-out, and every tour ends on the wide shot | Zooming out and back in between steps, and the pointer moving after the camera, read as stutter |
| Each shot frames a whole thing (a card, a row, the drawer), at no less than 1.25 so a zoom always reads, and keeps the element being acted on at least 40px inside the frame | Some zooms cut off the very button the pointer was pressing |
| Each feature app starts only when its section reaches the screen, and the tour waits for the app to go idle before the first move; the stage is promoted to its own layer only while moving | Neighbouring apps starting up stole frames and made zooms jump. Measured: the largest scale step per 50ms fell from 0.48 to 0.12, with every frame drawn |

## 37. Landing: product screens, hero walk-throughs, ribbon turn, Pricing, Download, footer (owner direction, Oct 20, 2026)

| Decision | Reason |
|---|---|
| Screens are shown as the platform itself: a rounded panel with a hairline and a soft lift, no browser or window bar | The owner asked to drop the browser chrome |
| Inside landing windows the app is the product, not a demo: Getting started is hidden (`.embed-hide`) and the hidden demo menu is off. The data stays | The hero should read as the real product |
| Hero: after the visitor takes over, each page they open plays a short walk-through of its own (`heroPageTours` in tours.ts) once they rest for 1.4s, and again whenever they come back to it. Any movement stops it at once. Walk-throughs point and hover and only click within the page | The owner asked that moving to another page shows its animation, and coming back plays it again |
| The header logo: only the ribbon moves, a single turn about its vertical axis with a dip in scale at the half turn (1.3s), on the first scroll of a visit, like Cursor's cube. The wordmark never moves | Cursor animates its mark, not its name |
| New "Set it up once" section with four still cards in the shape of Cursor's "Powerful, yet flexible": approval authority, every system, a readable policy file, and Slack commands | Fills the page with what Warg does, in Cursor's rhythm |
| New `/pricing` in Cursor's layout: Shadow free, then Team, Business and Enterprise, each showing "Contact us" with a Contact us button, until the owner sets prices (add them in `content/landing.ts`). The Monthly and Yearly toggle is hidden until some plan has a yearly price | The owner shared Cursor's pricing page as the model, and chose to hide prices for now |
| `/download` rebuilt in Cursor's layout: the app icon, version 1.0 marked coming soon, a card per platform with every build marked Soon, and "Use Warg today" (web, Slack) | The owner shared Cursor's download page; Warg is a web app for now |
| The footer is classic: the Warg logo and its line beside four link columns, then a bottom row under a hairline with the copyright and the theme switcher. The large wordmark was tried and removed | The owner preferred a classic footer |

## 38. Landing: five features, one animated card section, faster starts, flowing ribbon (owner direction, Oct 20, 2026)

| Decision | Reason |
|---|---|
| Five full feature windows, not eight: Approvals, Money, Customers, Shadow mode and Slack. Agents, Policies and the month-end report move down into the card section | Eight full windows was too much |
| "Set it up once" and "Built for how you buy" merge into one section of six animated cards: every agent (source picker), rules in plain English (a sentence typed, its steps appear), month-end report (lines assemble, then signed), approval authority (a $12,400 refund routed to the one person who can approve it), one call from your code, and commands in Slack (a command typed, the list narrows, Warg confirms). Each plays when a quarter of it is in view and again when you come back | The owner asked for one section, animated |
| Every screen sits fully inside its panel with all four rounded corners showing (12px, a hairline), and the whole window scales down when its panel is narrower, at any width | The rim at the panel edges looked wrong; the owner asked for a natural, fully visible screen |
| Pointer names are white in every window. `text-white` does not exist in this app's theme, so names use the app's `--on-solid` token | The names rendered in the ink color |
| Faster starts: the feature apps preload in the background one at a time after the hero settles, an app that loaded a while ago skips the settle wait, and a section counts as "came back" only after it was seen and fully left (the first arrival was reloading the preloaded app). Measured on a production build: the live app shows at once and the demo starts about a second after arrival; the hero pointer appears within a second of load; its loop is about a third shorter | Demos took too long to begin and to loop |
| A "learn about" link appears once per destination: a card in "Set it up once" drops its link when a full feature window above already links to the same page (Approval authority, Commands in Slack). The five shown features are one list, `featuresShown` in content/landing.ts | The owner asked not to repeat links |
| The dashboard keeps Warg's ribbon top left, with the workspace name (Fieldstone) beside it as the workspace switcher. Customers' own logos are not shown there | The owner chose Warg's logo over the company's |
| The ribbon flows: the mark is cut into 28 strips and a travelling wave runs through them (1.5s), when the page loads and whenever the logo is hovered, not on scroll. At rest the ribbon is one solid image. The wordmark never moves | The owner asked for a ribbon flowing through air, not a scroll trigger |

## 39. Landing: hero always the app, screens edge to edge, product-true cards, ribbon film (owner direction, Oct 20, 2026)

| Decision | Reason |
|---|---|
| The hero can never show the website: inside a landing window, page changes replace the history entry instead of adding one, and any marketing page that opens inside a frame sends itself to `/approvals` | The hero was seen starting on the landing site's Download page; frame history restored by Back, refresh or a return visit is the likely cause |
| Cause found for the hero starting on the Download page: the light hero screenshot shown while the app loads had been captured from the wrong page. All sixteen screenshots were retaken, and the capture now checks each frame is on its route and in its theme before saving | The visitor saw the Download page in the hero on every load |
| Feature screens fill their window edge to edge: without the sidebar, the app's main panel drops its inner margin, ring and rounding (`html[data-bare] #main`) | The inner margin showed as a white rim, brightest when a dialog dimmed the content but not the edge |
| "Set it up once" is six cards drawn from the app's own pieces and layout: agent rows (sparklines draw, a limit suggestion appears, Maya stars one), the rule writer (typed, three parsed steps, Add 3 steps pressed), approval authority (Discount ticked, limit typed to 5000, saved), the report summary (open items fall to zero, Sign off), the admin activity log (a limit change arrives on top), and notifications (one needing a person arrives, another marked read). The code and Slack command cards are gone | The cards should represent the product; Slack already has its own feature |
| The ribbon flows like a ribbon: its own artwork is laid on a 48 by 12 mesh in WebGL, and a travelling wave bends and twists the mesh in real time (the far end moves most, as if held at the left tip), with light catching each fold, then it settles back into the exact mark. 1.9s, on page load and on hover. At rest, and without WebGL or under reduced motion, it is the plain image. The wordmark never moves | The owner asked for the shape itself to flow, not a rigid twist |

## 40. Landing pacing, fixed-size cards, the flying ribbon (owner direction, Oct 20, 2026)

| Decision | Reason |
|---|---|
| The six "Set it up once" cards play 1.6 times slower (`CARD_PACE` in scripts.ts), so the cursor can be followed and every result lands where it can be seen | They were too fast to read |
| Nothing in a card changes size: each piece is pinned to the top of its panel with fixed row heights, and new rows in the activity log and notifications slide into a fixed three-row window while the oldest slides out below. Measured while playing: card and section heights change by 0px | Growing pieces moved the page while the visitor read it |
| Feature tours: camera moves 850ms (was 950ms), no pause longer than 1.5s; the hero keeps its own pace | Some demos felt slow and others fast; this sets one middle pace |
| The ribbon flies: on top of the travelling wave, the whole ribbon lifts, glides forward and banks with its tail trailing the head, then lands back into the exact mark (2.3s, on load and on hover) | The owner liked the flowing ribbon as a first version and asked for a flying ribbon |

## 41. The ribbon, rebuilt as a real ribbon (owner direction, Oct 20, 2026)

| Decision | Reason |
|---|---|
| The header ribbon is now real geometry, not a warped picture. Its spine, width and turn-over were fitted to the mark's own silhouette (94% overlap), and it is drawn in WebGL as a 3D strip carrying the mark's colours. When it plays, the shape itself changes: it unfurls into a long streamer, twists roll along it so it turns edge on and over, it stretches and narrows, its edges glow blue to green as they come round, and it curls back into the exact mark. 2.6s, on page load and on hover; the still mark and the ribbon hand over in the first and last moments, where they are the same shape. Without WebGL or under reduced motion it is the still mark. The wordmark never moves | The owner asked for the shape to change, not just move |

## 42. Toasts, hero walk-throughs, looping cards, the real mobile app (owner direction, Oct 21, 2026)

| Decision | Reason |
|---|---|
| Toasts, in the app and inside every landing window, are a slim dark pill at the bottom centre: the outcome's small coloured mark, the title, the detail on the same line in a quieter tone, an optional action. No tinted card, no close button. They leave on their own after 3 seconds, or 5 when they offer an action such as Undo | The green card in the bottom right was heavy and stayed |
| Hero, after the visitor takes over: each page's walk-through starts 0.7s after they rest (was 1.4s), moves faster (380 to 650ms per move), covers the page's significant parts (three or four stops, scrolling to parts below the fold), and the cursor stays put between pages instead of leaving | The owner wanted the cursor to carry on through the pages, faster |
| The six "Set it up once" cards loop: each rests on its finished state for 3 seconds, then plays again; paused while off screen | The owner asked for them to keep playing |
| On phones every live window runs the app at the phone's own width, full size, inset 10px in a taller panel (580px hero, 560px features), so the visitor sees Warg's real mobile layout instead of a shrunken desktop. Tighter section spacing on phones. The Slack drawing, which has no phone layout, still scales to fit | Cursor shows its product legibly on phones; a scaled desktop was unreadable |

## 43. Toast, true-scale phones, smart tours, the ribbon lay-in, the record (owner direction, Oct 21, 2026)

| Decision | Reason |
|---|---|
| Toasts use the convention most products ship (Sonner's default, as on Vercel and Linear): a light card with a hairline border and a soft shadow, a small coloured icon, the title, the detail under it, and an optional action button; bottom right, stacked, gone after 4 seconds (6 with an action) | The tinted green card and the dark pill both read as off |
| Phones show the desktop screens at true scale, cropped, and the crop pans to follow each action (the way Cursor shows its product on a phone); nothing is shrunk | A scaled-down desktop was unreadable and the mobile app layout was not what the owner wanted |
| After a visitor takes over the hero, each page's tour starts as soon as the page has drawn, and only a click, scroll or key interrupts it; moving the mouse does not | The owner wanted the cursor to carry on immediately inside the page they opened |
| Tours tell one story each and the camera frames what is being read: the limit proposal, its confirmation and the new $1,000.00 limit; the exceptions count, the row that ran twice and its reconciliation; the overdue promise, open commitments and the item that slipped; the shadow totals and the by-agent table. Zooms reach 1.45 to 1.6; a region too wide to fit is framed around the element being acted on instead of being cut at an arbitrary edge. Every step was verified to find its element | Zooms that barely moved or cut cards in half read as broken |
| The ribbon is drawn from a spine fitted to the mark (94%, now including its inner tip), with the mark's own pixels on it so its rest pose is exactly the mark. On page load it lays itself down from tail to head, each stretch turning in the air and settling; on hover a turn runs along the whole ribbon like a gust. The turn is capped short of edge on, so the ribbon narrows and catches the light but never breaks. Audited frame by frame at 6x | The earlier versions tore, thinned to a worm, or did not change shape |
| The sign-up panel is no longer a carousel. It is the record, live: one headline, agent actions arriving and resolving to their outcomes (approved automatically, sent to a named person, changed to a safer version, blocked), a count of what was decided during this visit, and last month's real totals from the product's data. One quiet motion, no slides or controls. The old carousel and its slides were removed | The sign-up page should make one promise and prove it, not repeat the landing page |

## 16. Open risks I will watch during the build

- Sonner's internal transform may resist the 4px override. If it does, I switch to the in-house toast store named above, keeping the same `toast()` API.
- A sticky first column inside `TableVirtuoso` needs `border-collapse: separate` and a solid cell background, or the rows show through. I will verify this in both themes.
- Portaling overlays into the panel means Radix needs a `container` prop on every Portal. I will centralize this in one `PanelPortal` helper.
