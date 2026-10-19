# Warg dashboard: build brief

Read this entire file before writing any code. It is the single source of truth for the first version of the Warg web dashboard.

The `reference/` folder holds 51 screens from Unify, an AI outbound sales product, collected from Mobbin. Warg's dashboard must match Unify's quality and feel closely: the same layout structure, positioning, spacing rhythm, type scale, density, interaction patterns, and calm, premium tone. A person who likes Unify should feel at home in Warg. Nothing in Warg should look cheaper, busier, or more generic than Unify.

What Warg changes: the brand (name, logo, color hue, typefaces), corner radii, the left sidebar instead of top tabs, and the product content. Section 5 lists every one of these exactly. Where this brief and a screenshot disagree, this brief wins. Where this brief is silent, copy what Unify does.

Do not copy Unify's logo, wordmark, product names, copy, or imagery.

---

## 1. What Warg is

Companies now run many AI agents, some built in-house and some bought from vendors like Decagon or Sierra. Those agents take real actions: issuing refunds, giving discounts, placing purchase orders, granting system access, sending email campaigns.

Every agent action routes through Warg before it executes. Warg checks the action against the company's policies and the agent's limits, then does one of four things:

1. Approves it automatically, because it is inside the agent's limit and policy.
2. Approves a safer version, for example a partial refund or store credit instead of cash.
3. Sends it to a person for a decision.
4. Blocks it.

Every decision is recorded: what the agent proposed, the evidence it used, the policy that applied, who approved it and why, and what happened afterward.

Warg also learns. When a manager approves the same kind of action many times with clean outcomes, Warg suggests raising that agent's limit and shows the evidence. Human approvals go down over time.

The pitch in one sentence: your agents are taking actions, Warg decides which ones happen, and proves every decision.

## 2. Who uses it

**Approvers** are support leads, sales managers, controllers, and IT admins, not engineers. They open Warg to clear their queue fast and get back to work. They are the most important user.

**Admins** are usually operations or finance leads. They connect agents, write policies, set limits, and manage the team.

**Auditors** search the decision record and export evidence.

Design for the approver first.

## 3. Scope of this build

Build these, and only these:

| Area | What it is |
|---|---|
| Sign in | Email and password, Google sign in, forgot password, verify code |
| First-run setup | Onboarding form and a setup checklist |
| Approvals (home) | The queue of actions waiting for a human decision |
| Decisions | The searchable record of every decision ever made |
| Agents | Agent list, agent detail with limits and limit suggestions, connect agent wizard |
| Policies | Policy list, policy editor with drafts, publishing, and versions |
| Settings | Profile, notifications, delegation, workspace, team, integrations |
| Shell | Sidebar, avatar menu, command search, toasts, dialogs |

Do not build: Exposure, Ask Warg (chat), reversal of actions, billing. Do not show links to them. The images in `reference/08-later-phase/` are there only so later work stays consistent.

There is no backend. Use typed mock data in `lib/mock/` and local React state. Keep all data access behind functions in `lib/data.ts` so a real API can replace the mock layer later without touching components.

## 4. Stack

- Next.js (App Router), TypeScript in strict mode.
- Tailwind CSS v4. Every token in section 5 is defined once in `app/globals.css` with `@theme` and CSS variables. Components never contain raw hex values or arbitrary pixel values that are not on the scale.
- Icons: `lucide-react`, 16px, stroke width 1.5. Unify uses thin outline icons at this size. Never mix in another icon set.
- Fonts: self-hosted with `@fontsource` packages (`@fontsource-variable/hanken-grotesk`, `@fontsource/newsreader`, `@fontsource/ibm-plex-mono`), so builds do not depend on Google Fonts.
- No prebuilt component kit installed as a dependency. Primitives live in `components/ui/` as source you own. You may start a primitive from shadcn/ui or Arc source (section 4.1), but restyle it fully to section 5 before using it. The primitives are: Button, IconButton, Input, Textarea, Select, Combobox, Menu, Dialog, Sheet, Drawer, Toast, Badge, Chip, Avatar, AgentAvatar, Table, Tabs, Toggle, Checkbox, Tooltip, Kbd, Banner, EmptyState, MetricCard.
- Accessibility: real buttons and links, labelled inputs, focus trapped in dialogs, Escape closes the top overlay, visible focus rings, color contrast at WCAG AA.

```
app/
  (auth)/sign-in/page.tsx
  (auth)/forgot-password/page.tsx
  (auth)/verify/page.tsx
  (onboarding)/welcome/page.tsx
  (app)/layout.tsx                 sidebar and panel shell
  (app)/approvals/page.tsx         home; "/" redirects here
  (app)/decisions/page.tsx
  (app)/agents/page.tsx
  (app)/agents/[id]/page.tsx
  (app)/policies/page.tsx
  (app)/policies/[id]/page.tsx
  (app)/settings/[section]/page.tsx
components/
  ui/  shell/  approvals/  decisions/  agents/  policies/  settings/
lib/
  types.ts  data.ts  format.ts  mock/
```

### 4.1 Libraries and design sources

These libraries and references are available. Study each one, then decide which to use and how, based on what fits Warg and what you learn from the Unify references. Record every choice and the reason for it in `DECISIONS.md`. Anything you use must be styled to the tokens in section 5 and must follow the motion rules in 5.7.

| Library | Link | Likely fit in Warg |
|---|---|---|
| NumberFlow (`@number-flow/react`) | https://number-flow.barvian.me | Counts and metric values that change after a user action or filter change |
| input-otp | https://input-otp.rodz.dev | The 6-digit verify code in the sign-in flow |
| Liveline | https://benji.org/liveline | Real-time charts. Exposure is out of scope for this build, so only use it if a screen in scope truly needs a live chart |
| Leva | https://leva.pmnd.rs | Tuning tokens and spacing during development. If used, it must never ship in production |
| cmdk | https://github.com/dip/cmdk | The command dialog |
| Virtuoso (`react-virtuoso`) | https://virtuoso.dev | The Decisions table and any long list |
| dnd kit | https://dndkit.com | Reordering nodes in the policy editor |
| Sonner | https://sonner.emilkowal.ski | Toasts |

Design sources for component-level detail:

| Source | Link or install | Use it for |
|---|---|---|
| Arc | https://uiarc.dev, MCP: `claude mcp add --transport http arc https://uiarc.dev/api/mcp`, skill: `npx shadcn@latest add https://uiarc.dev/r/arc-skill.json` | How specific components are built, structured, and behave |
| Beautiful UI | https://www.beautifului.dev | Examples of very well made interfaces and components |
| Emil Kowalski's skill | `npx skills add emilkowalski/skill` | Interaction polish, component feel, and animation judgment |

Order of authority when sources disagree: this brief first, then the Unify references, then your own judgment informed by Arc, Emil's skill, and Beautiful UI. The Unify references own layout and positioning. The design sources inform the detail and feel of individual components.

## 5. Design system

### 5.1 How to read the screenshots

Every reference image is a 1440px-wide browser window captured at 1920px. Divide any pixel distance you measure in an image by 1.333 to get the CSS value. All numbers in this brief are already in CSS pixels at a 1440px viewport. Build and review at 1440 x 900 first.

### 5.2 The Unify principles Warg keeps

These are what make Unify feel premium. Keep every one.

1. **One framed work panel.** The app background is a soft grey. All content sits in a single large panel with a 1px border, inset 6px from the right and bottom edges of the window, with rounded corners. The navigation sits outside the panel, on the background. This frame is the signature of the layout.
2. **Near-white, warm-free calm.** Surfaces are off-white, not pure white. Section backgrounds are one small step darker. Contrast between surfaces is subtle and created by 1px borders, never by shadows.
3. **Header row, toolbar row, content.** Every list page starts with a slim header row (title, a vertical divider, a count) then a toolbar row (search, sort, filters, display), each separated by a full-width 1px border. Then the content. No big hero titles inside the app.
4. **Generous rows, quiet text.** Rows are tall (44px single line, 60px two lines). Primary text is near-black, secondary text is mid grey. Nothing is bold except names and titles at weight 500.
5. **Serif only for moments.** The serif appears only on sign-in titles, the greeting, and empty-state headlines. Page titles inside the app are sans serif.
6. **Black primary action, outline secondary.** One black button per area. Everything else is an outline or soft grey button. Shortcut hints sit inside buttons as small key caps.
7. **Floating action bar.** When a person reviews one item at a time, the actions float in a pill-shaped bar centered at the bottom of the content, with a soft shadow.
8. **Dot-grid canvas for previews.** When an item is shown for review (Unify's email draft, sequence steps), it sits as a white card on a faint dot-grid background. This separates "the thing being judged" from the interface.
9. **Status as quiet tinted chips.** Small chips with a pale tint and darker text of the same hue. Never solid saturated badges.
10. **Pills for filters, rectangles for actions.** Filter toggles (Starred, Active, Owner) are fully rounded pills. Action buttons are rectangles.
11. **Confirmation everywhere it matters.** Publishing, pausing, deleting, and skipping all open a small confirm dialog, then a toast confirms the result.
12. **Plain, direct copy.** Short sentences that say what happens. Toasts state the result and the object.

### 5.3 What Warg changes

| Area | Unify | Warg |
|---|---|---|
| Navigation | Top tabs centered in a 46px bar | Left sidebar, 232px, on the app background (section 6) |
| Color hue | Warm off-whites, pink-tinted avatars | Cool neutral greys with a deep indigo accent |
| Sans font | Proprietary grotesk | Hanken Grotesk |
| Serif font | Tight condensed serif | Newsreader, tracking -0.02em |
| Radius | 4px controls, 6px cards, 8px panel | 6px controls, 8px cards, 12px panel |
| Separators in meta text | Middle dots | Vertical 1px dividers or commas |
| Copy case | Some Title Case ("Verify Your Identity") | Sentence case everywhere |
| AI marker | Sparkle icon and "Agentic" chip | No sparkles. Agents are identified by their square avatar |

### 5.4 Color tokens

Each Warg token sits at the same lightness step as the Unify value it replaces, shifted from warm to cool. Keep these relationships exactly. They are what make the screens feel as calm as Unify.

| Token | Unify (measured) | Warg light | Use |
|---|---|---|---|
| `bg-app` | `#F6F4F3` | `#F3F4F5` | Window background behind the panel and under the sidebar |
| `bg-panel` | `#FFFDFC` | `#FCFCFD` | The main panel, tables, dialogs, cards |
| `bg-section` | `#FAF8F6` | `#F8F9FA` | Section areas inside the panel (list area, editor canvas) |
| `bg-sunken` | `#F6F4F3` | `#F3F4F5` | Metric strip background, disabled fields |
| `bg-selected` | `#F2EEE9` | `#ECEEF1` | Selected nav item, hovered row, selected menu item |
| `bg-button-soft` | `#F6F4F3` | `#F3F4F5` | Soft secondary buttons (Sort, Columns) |
| `border` | `#E9E7E6` | `#E6E8EB` | All default 1px borders and dividers |
| `border-strong` | `#DAD7D5` | `#D3D7DC` | Inputs, outline buttons, focused cards |
| `ink` | `#1C1A19` | `#1A1C1F` | Primary text, primary button background |
| `ink-secondary` | `#6F6D6B` | `#6A6F76` | Secondary text, counts, table headers |
| `ink-tertiary` | `#9C9997` | `#9AA0A7` | Placeholders, timestamps, disabled text |
| `accent` | n/a | `#2F3E9E` | Focus rings, links on hover, selected tab marker in charts, info chips |
| `accent-soft` | `#EEFFFF` (teal banner) | `#EEF0FA` | Info banner background (unpublished changes) |
| `accent-border` | teal | `#C9CFEF` | Info banner border |
| `dot-grid` | `#D9D6D3` dots | `#D5D9DE` dots | 1px dots every 20px on `bg-section` |

Status chips and toasts. Text color on the tint background, with a 1px border in the border color for toasts and banners:

| Status | Text | Tint | Border |
|---|---|---|---|
| Approved | `#22663F` | `#E7F6EC` | `#B9E0C6` |
| Approved with changes | `#2F3E9E` | `#EEF0FA` | `#C9CFEF` |
| Waiting | `#8A5A0B` | `#FBF1DE` | `#EED6A6` |
| Rejected or blocked | `#9E3326` | `#FBEAE7` | `#EFC4BD` |
| Reversed | `#4A4F57` | `#EEEFF1` | `#D3D7DC` |
| Neutral chip (Draft, counts) | `#1A1C1F` | `#E9EBEE` | none |

Dark theme, same token names:

| Token | Warg dark |
|---|---|
| `bg-app` | `#0F1113` |
| `bg-panel` | `#16181B` |
| `bg-section` | `#131518` |
| `bg-sunken` | `#1C1F23` |
| `bg-selected` | `#23272C` |
| `border` | `#262A2F` |
| `border-strong` | `#353A40` |
| `ink` | `#ECEDEF` |
| `ink-secondary` | `#A2A8AF` |
| `ink-tertiary` | `#6E747B` |
| `accent` | `#8E9BEA` |
| `accent-soft` | `#1E2240` |
| `dot-grid` | `#2A2E34` |

In dark mode the primary button is `#ECEDEF` with `#16181B` text. Status tints become the hue at 14% opacity over `bg-panel`, with text at full strength. See `07-shared-patterns/238` and `241` for how Unify keeps density and hierarchy in dark mode.

### 5.5 Typography

| Role | Font | Size / line height | Weight | Unify equivalent |
|---|---|---|---|---|
| Auth title | Newsreader | 34 / 40, tracking -0.02em | 500 | "Sign in to Unify" |
| Greeting and empty-state headline | Newsreader | 28 / 34, tracking -0.02em | 500 | "Afternoon, Alex.", "Organize your prospects" |
| Detail title | Hanken Grotesk | 18 / 26 | 500 | Sequence name on detail page |
| Page title (header row) | Hanken Grotesk | 15 / 22 | 500 | "People", "Sequences" |
| Section title | Hanken Grotesk | 16 / 24 | 500 | "Sequences" above the list, "General" in settings |
| Body, rows, controls | Hanken Grotesk | 15 / 22 | 400 | Table cells, menu items, buttons |
| Secondary | Hanken Grotesk | 14 / 20 | 400 | Emails under names, descriptions |
| Labels and table headers | Hanken Grotesk | 13 / 18 | 400, `ink-secondary` | "Name", "Last Web Activity" |
| Metric value | Hanken Grotesk | 22 / 28 | 400, tabular | Metric card numbers |
| Key cap | Hanken Grotesk | 12 / 16 | 500 | The "R" in "Mark ready" |
| IDs and hashes | IBM Plex Mono | 13 / 18 | 400 | Not in Unify; record IDs only |

Rules:
- Sentence case for everything, including buttons and titles.
- Money and counts use `tabular-nums`. Right-align money in tables.
- Money shows the currency symbol and cents where they exist: `$2,000.00`.
- Never use all caps, letter-spaced labels, or bold beyond weight 500 (except 600 for the count inside a chip).

### 5.6 Spacing, sizing, radius, depth

Spacing uses a 4px scale. These are the measured Unify values; use them.

| Element | Size |
|---|---|
| Panel inset from window right and bottom edges | 6px |
| Panel inset from window top | 6px |
| Panel border and radius | 1px `border`, 12px radius |
| Panel horizontal padding for header, toolbar, and content | 32px |
| Header row height | 52px, bottom border |
| Toolbar row height | 56px, bottom border |
| Control height (inputs, buttons, pills in toolbars) | 32px |
| Large control height (auth forms) | 48px |
| Primary button in a top bar (Publish) | 36px |
| Gap between toolbar controls | 8px |
| Table header row | 32px |
| Table row, one line | 44px |
| Table row, two lines (name plus email) | 60px |
| Queue item | 56px |
| Sidebar item | 32px, 8px horizontal padding, 10px icon-to-label gap |
| Settings nav item | 34px |
| Menu item | 34px, 8px horizontal padding |
| Avatar in rows | 28px. Queue: 32px. Detail header: 40px. Profile: 56px |
| Icon size | 16px everywhere, 14px inside chips |

Radius:

| Element | Warg radius |
|---|---|
| Buttons, inputs, selects, menu items, chips | 6px |
| Cards, list rows shown as cards, menus, popovers, toasts, banners | 8px |
| Dialogs and drawers | 12px |
| Main panel | 12px |
| Filter pills, floating action bar, key caps in pills | full |
| Human avatars | full circle |
| Agent avatars | 8px rounded square (6px at 28px size) |

Depth:
- No shadows on cards, rows, or panels. Borders only.
- Menus and popovers: `0 4px 16px rgba(20, 22, 26, 0.08)` plus 1px border.
- Dialogs: `0 16px 48px rgba(20, 22, 26, 0.16)` over a scrim of `rgba(20, 22, 26, 0.32)`.
- Floating action bar: `0 6px 20px rgba(20, 22, 26, 0.10)` plus 1px border.

### 5.7 Motion

Unify barely animates. Match that.
- Animate only what the user triggered: menus, dialogs, drawers, sheets, toasts. Duration 140ms, ease-out, opacity plus at most 4px of movement. Drawers slide 16px.
- Selecting a queue item swaps the detail instantly. No transition.
- Respect `prefers-reduced-motion` by removing movement.
- Never: pulsing dots, ping effects, animated status icons, shimmer skeletons, animated gradients, hover lifts, page entrance animations, typing effects.
- Unify's "Saving" spinner next to Publish is the one allowed spinner: a static ring icon that rotates only while a save is in flight.

### 5.8 Banned patterns

- Em dashes and en dashes anywhere in UI copy.
- Middle dots as separators. Unify uses them; Warg uses vertical dividers or commas.
- Arrows appended to button or link text.
- Emoji.
- Gradients of any kind.
- Sparkle, wand, or star-burst icons meaning "AI".
- All-caps or tracked-out labels.
- Grids of identical rounded cards with soft shadows.
- Large decorative numbers with colored accents.
- Marketing words in the UI: seamless, powerful, unlock, supercharge, effortless, magic.

## 6. App shell

References: `06-settings/244-profile.png` for the left navigation style (grouped items, icons, selected state), `02-approvals/48-queue-with-detail.png` for the framed panel and the collapse button, `06-settings/236-avatar-menu.png` for the account menu.

### Layout

```
+----------------+---------------------------------------------------+
| sidebar 232px  |  6px gap                                          |
| on bg-app      |  +---------------------------------------------+  |
|                |  | main panel, bg-panel, 1px border, 12px radius|  |
|                |  |                                             |  |
|                |  |                                             |  |
|                |  +---------------------------------------------+  |
|                |  6px gap                                          |
+----------------+---------------------------------------------------+
```

The sidebar has no border and no background of its own. It sits directly on `bg-app`, the way Unify's top navigation does. The panel takes the rest of the window with a 6px gap on the top, right, and bottom.

### Sidebar contents, top to bottom

1. **Workspace row**, 44px: Warg raven mark (20px, monoline, `ink`), workspace name in 15/500, a chevron that opens a workspace switcher, and a collapse button (lucide `PanelLeft`) aligned right, exactly like Unify's collapse button at the top of its chat column.
2. **Search row**: a 32px soft button reading "Search" with a `⌘K` key cap on the right. Opens the command dialog.
3. **Main navigation**, 4px gap between items: Approvals, Decisions, Agents, Policies. Each is a 16px icon plus a 15px label. Approvals shows a count chip on the right using the Waiting status colors.
4. **Watching**: a 13px `ink-secondary` group label like Unify's "Recents", followed by up to 5 pinned agents or saved views. Agent items show a 16px agent avatar and the agent name, truncated with an ellipsis, exactly like Unify's recent chats list. An item with something waiting shows a 6px dot on the right in the Waiting text color, the way Unify marks unread chats. The dot never animates.
5. Flexible space.
6. **Notifications** (bell icon, count chip if any), **Help**, **Settings**.
7. **Profile row**, 48px: 28px circular avatar, full name in 15/500 with role in 13 `ink-secondary` under it. Clicking opens the avatar menu upward.

Selected item: `bg-selected` background, 6px radius, `ink` text. Unselected: `ink-secondary` text and icon, turning `ink` on hover with `bg-selected` at 60% opacity.

Collapsed sidebar: 56px wide, icons only, tooltips on hover, the Approvals count shown as a small chip over the icon.

### Avatar menu

Match `06-settings/236-avatar-menu.png`. A 280px menu with:
1. Workspace name in 15/500 and "Pro plan, 6 members" in 14 `ink-secondary`.
2. The user's email in 14 `ink-secondary`.
3. Theme row: icon, the label "Theme", and an inline select on the right showing Light, Dark, or System. This is a select inside the row, not a submenu, exactly like Unify.
4. Profile, Delegate approvals, Keyboard shortcuts, Settings.
5. Sign out.

### Avatars

Human avatars are circles with a photo, or initials in 13/500 `ink` on `bg-selected`. Agent avatars are rounded squares with the agent's first letter in white on a muted hue derived from the agent id, with the vendor name shown next to the agent name wherever there is space. This shape rule holds on every screen so anyone can tell at a glance whether a person or an agent did something.

### Header row inside the panel

Match `03-decisions/178-dense-table.png`. Left: page title in 15/500 `ink`, a 1px x 18px vertical divider in `border`, then the count in 15/400 `ink-secondary` ("9 waiting", "412 decisions"). Right: page actions. 52px tall with a bottom border running the full panel width.

On detail pages, the header row becomes the detail header from `04-agents/201-detail-metrics-and-table.png`: back chevron, title 18/500, chips, star to add to Watching, and actions on the right.

### Command dialog

Opens with `⌘K`. 560px wide dialog, 48px search input at the top with no border except a bottom divider, results grouped under 13px labels (Agents, Policies, Decisions), each result 40px with icon or avatar, keyboard navigable.

## 7. Screens

For each screen: open the listed reference images first, reproduce their layout and proportions, then apply Warg content and tokens.

### 7.1 Sign in, forgot password, verify code

References: `01-sign-in-and-onboarding/279`, `281`, `286`, `287`.

Two equal halves, no panel frame.

Left half, `bg-panel`:
- A very faint, oversized Warg raven mark (160px, `ink` at 3% opacity) centered near the top, like Unify's faded logo.
- A centered column 304px wide, vertically placed slightly above center.
- Title in Newsreader 34/40: "Sign in to Warg".
- 32px gap, then a 48px outline button "Continue with Google" with the Google mark.
- "or" divider: 1px lines on both sides of 13px `ink-secondary` text, 20px vertical margin.
- 48px email input, 6px radius, `border-strong`, placeholder "Email address".
- 16px gap, then a 48px full-width black button "Continue".
- 20px gap, then "Don't have an account? Request access", with the link underlined in `ink`.
- Second step shows the email as a read-only field with an Edit link inside, then the password field with a show and hide eye icon, and a "Forgot password?" underlined link under it, as in `281`.
- Errors appear under the field in the Rejected text color at 13px, and the field border turns the same color: "That password is incorrect. Try again or reset it."

Right half: a full-bleed photograph at `public/auth-background.jpg`, `object-fit: cover`. On top of it, like Unify, a floating static product card: a cropped Warg approval queue card (white panel, 8px radius, faint shadow) showing four waiting actions, positioned so it bleeds off the right edge, with two small pill buttons under it ("Approve within policy", "Send to Maya"). Until the photo exists, use a `#15171A` background. Photo direction: dark, quiet, textured. Feathers, wet stone, or night sky. No people, offices, or screens.

Verify code: title "Check your email", line "We sent a 6-digit code to priya@fieldstone.com", one 48px code input, Continue, "Didn't get a code? Resend", and a "Go back" link, matching `287`.

### 7.2 First-run setup

References: `01-sign-in-and-onboarding/13-onboarding-form.png`, `16-guided-setup-checklist.png`.

Onboarding form: on `bg-panel` with the small Warg mark top left, a centered 480px card with a three-dot step indicator at the top center and "Log out" top right inside the card, exactly as in `13`. Title in Newsreader 28: "Let's set up your workspace." Fields: your name (two inputs side by side), your role (select), company website, how many agents do you run today (select). A full-width Continue button, disabled until required fields are filled. Under the card, a 12px `ink-tertiary` line about terms.

Setup checklist: after onboarding, Approvals shows a right column panel, 320px, like Unify's "Guided Setup" in `16`: a circular check icon, title "Guided setup" in 18/500, one line of description, then four bordered rows, each with an icon, a 15/500 title, a 14 description, and a chevron: Connect your first agent, Write your first policy, Invite your team, Connect Slack. Completed rows show a check and move to the bottom in `ink-tertiary`. A close button dismisses the panel.

### 7.3 Approvals (home)

References: `02-approvals/48-queue-with-detail.png` is the master reference for this screen. Also `59`, `60`, `62` for states after a decision, `29` for choice cards, `111` for the context banner.

This screen is a direct adaptation of Unify's enrollment queue. Keep its proportions.

**Header row:** "Approvals", divider, "9 waiting". Right: a segmented control "Assigned to me" and "Everyone".

**Toolbar row:** filter pills like `04-agents/214`: Agent (dropdown pill), Action type (dropdown pill), Team (dropdown pill), and a "Close to timing out" toggle pill with a small Waiting-colored dot.

**Body, split into two columns:**

Left column, 320px, `bg-panel`, right border:
- A 44px subheader: "Queue" in 15/500 with a count chip, like Unify's "Enrollment queue 6".
- The list. Each item is 56px and laid out like Unify's queue rows: 32px agent avatar, two lines (summary in 15/400 `ink`, truncated: "Refund $2,000.00 to Dana Whitfield"; then agent name and wait time in 14 `ink-secondary`: "Support agent, 14 min"), and on the right a 20px empty circle used to select the item for bulk approval, exactly where Unify places its circles.
- The selected item is drawn as a white card with a 1px `border-strong` border and 8px radius, inset 8px, matching Unify's selected Kristen Jones row.
- Items close to their timeout show the wait time in the Waiting text color.
- Pinned to the bottom of the column, in a 16px padded area with a top border, two full-width buttons exactly like Unify's "Mark all as ready" and "Enroll ready (0)": an outline button "Select all within policy" and a soft filled button "Approve selected (0)" that is disabled until items are selected.

Right column, the review canvas:
- `bg-section` with the dot grid, like Unify's preview canvas.
- A 44px subheader on `bg-panel` with a bottom border: the agent's avatar, agent name in 15/500 underlined as a link, then "Support, Decagon" in 15 `ink-secondary`, then on the right an icon button to open the agent, and up and down chevrons to move through the queue, exactly as Unify shows the prospect name above the draft.
- Centered in the canvas, with 24px top margin, a white review card, max width 640px, 8px radius, 1px `border`. It mirrors Unify's email card and is built as stacked sections separated by 1px dividers:
  1. A tinted top strip, like Unify's "Step 1 Automatic Email Day 1" strip: an action-type icon in a 28px circle, "Refund" in 15/500, and "Waiting 14 min" in 15 `ink-secondary`.
  2. Field rows, laid out like Unify's From, To, Subject lines (label in `ink-secondary` at 15px, value in `ink`): Amount, Customer, Order, Requested, Times out.
  3. The agent's message, in 15/22 `ink`, like the email body: the agent's own reasoning in plain paragraphs.
  4. "Why this needs you": one sentence with the policy linked: "Above this agent's $500.00 refund limit. Policy: Refunds over limit, version 4."
  5. "Evidence": a list of rows, each an icon, a label, and the source system in `ink-secondary` ("Order #48213, Shopify"). Each opens in a side sheet.
  6. "Track record": "This agent proposed 212 refunds in the last 30 days. 205 were approved without changes. None had a bad outcome."
  7. "If approved": "Reversible for 30 days through Stripe." or "Cannot be reversed once sent." The second version uses the Rejected text color.
- Floating decision bar, centered 24px above the bottom of the canvas, styled exactly like Unify's pill bar in `48`: a full-radius container with a 1px border and soft shadow holding, left to right, a round icon button to skip (lucide `SkipForward`, tooltip "Skip for now"), an outline pill "Reject" with key cap `R`, an outline pill "Change" with key cap `E`, and a black pill "Approve" with key cap `A`. Key caps are 20px rounded squares; on the black button they use a slightly lighter dark fill, as Unify's "R" does.

**Deciding:**
- Approve or Reject opens a reason row that slides up 8px from inside the decision bar: a single-line input prefilled with the most common reason for this action type, a "Confirm" button, and Enter to submit. Every decision needs a reason.
- Change opens a side sheet with the editable amount and the safer options Warg offers, shown as choice cards like Unify's question card in `29` (numbered options with a key hint on the right: "1 Refund $500.00 now and $1,500.00 as store credit", "2 Refund $1,000.00", "3 Other amount").
- After the decision, the item in the queue shows a filled check circle where the empty circle was, as in Unify's `60`, then the next item opens. The decided item leaves the queue when the user moves on.
- A toast appears: "Approved. Refund sent to Dana Whitfield." with an Undo action for 5 seconds.

**Keyboard:** J and K or the arrow keys move through the queue, A approves, R rejects, E opens Change, X toggles the selection circle, Enter confirms, Escape cancels.

**Empty state**, modeled on Unify's home greeting in `08-later-phase/24-chat-home.png`: centered in the canvas, Newsreader 28 on two lines: "Afternoon, Priya." then "Nothing is waiting for you." Under it in 15 `ink-secondary`: "Your agents are working inside their limits." and a soft button "View today's decisions".

### 7.4 Decisions

References: `03-decisions/178` for density and columns, `107` for grouped rows, `159` for the nested filter menu, `168` for the display menu, `153` for saving a view, `166` for empty results, `134` and `136` for the drawer and timeline, `233` for the export toast.

**Header row:** "Decisions", divider, "412 decisions". Right: soft button "Export" with a download icon, outline button "Save view".

**Tabs row**, like Unify's "To do / Done" in `159`: All, Waiting, Approved, Rejected, Reversed. 15px labels, 2px `ink` underline on the active tab, 44px tall with a bottom border.

**Toolbar row:** a view select on the left like Unify's "Initial call" select (shows the current saved view), then a soft "Filter" button that opens the nested menu exactly as in `159`: Status, Agent, Vendor, Action type, Decided by, Policy, Amount, Date. Each opens a second menu to the right with a search field and checkable options. Active filters appear as removable pills after the Filter button. On the right: search input (240px, magnifier icon, placeholder "Search by ID, customer, or agent"), and a "Display" button that opens the menu from `168` with Group by (None, Status, Agent, Decided by), Sort by, and toggleable property chips for columns.

**Table**, full panel width, matching `178`:
- 32px header in 13 `ink-secondary`, rows 44px.
- The first column is sticky with a 1px vertical divider on its right, exactly like Unify's Name column.
- Columns: Action (agent avatar plus summary), Record (mono ID), Amount (right aligned), Status (chip), Decided by (human avatar and name, or "Policy" with the policy name), Reason (truncated), Outcome, Time.
- Group headers, when grouping, match `107`: a full-width 36px row tinted with the group's status tint, the group label in its status text color, and a count.
- Row hover: `bg-selected` at 60%. Selected row: `bg-selected`.

**Drawer**, matching `134` and `136`:
- Opens from the right inside the panel, 540px wide, full height, left border, `bg-panel`.
- Top bar, 52px: on the right, up and down chevrons to move to the previous and next record, and a close button. This prev and next control is important; keep it.
- Identity block: agent avatar 40px, summary in 18/500, then the record ID in mono with a copy icon, and the status chip. Actions on the right: outline button "Export record", and a menu button.
- Tabs: Overview, Timeline, Evidence.
- Overview: the same field rows as the Approvals review card, plus "Decided by", "Reason", "Policy version", and "Outcome".
- Timeline: exactly the pattern of `136`. Events grouped by day under centered date separators ("Thu, Aug 6, 2026" between two 1px lines). Each event is one sentence with linked objects underlined and the time in `ink-tertiary` after it:
  - "Support agent proposed a refund of $2,000.00 to Dana Whitfield 10:42 AM"
  - "Refunds over limit, version 4 sent it to Maya Chen 10:42 AM"
  - "Maya Chen approved it: Long-term customer, damaged item confirmed in photos 10:56 AM"
  - "Warg sent the refund through Stripe 10:56 AM"
  - "No further contact from the customer after 7 days Aug 13, 9:00 AM"
- At the bottom of the Timeline tab, a 13px `ink-tertiary` line with the record hash in mono.

**Export toast**, matching `233`: "Export ready. Your CSV is in Downloads."

**Empty results**, matching `166`: centered icon, "No decisions match these filters." and an outline button "Clear filters".

### 7.5 Agents

References: `04-agents/214` for the list, `201` for the detail page, `203` for per-action rows, `206` and `207` for pausing, `07-shared-patterns/186` and `190` for the connect wizard.

**List page**, matching `214`:
- Header row: "Agents", divider, "5 agents". Right: black button "Connect agent".
- Toolbar row: pills "Watching" (star icon), "Active" (green dot), and an "Owner" dropdown pill, plus search on the right.
- Content on `bg-section`, padded 32px. Section title "Agents" in 16/500.
- Each agent is a bordered row card, 8px radius, `bg-panel`, laid out exactly like Unify's sequence rows: left block with agent name in 15/500, vendor chip, and a status dot; under it, "Owner Maya Chen" and "Model 2026-09-30" separated by a vertical divider in 14 `ink-secondary`. Then metric columns separated by 1px vertical dividers, each a number in 15/400 on top and a 14 `ink-secondary` label below: Actions (30 days), Autonomy, Waiting, Approved unchanged, Bad outcomes. On the far right a star toggle (adds to Watching) and a menu button (Edit, Pause, Remove).
- An agent with a pending limit suggestion shows a small neutral chip "Limit suggestion" next to its name.

**Connect agent wizard**, matching `186` and `190`: a large dialog, 880px by 600px. Left rail 200px with the steps as a vertical list, each with a status circle: Choose source, Authorize, Choose actions, Set limits, Review. Right side holds the step content, with Back and Next at the bottom. Choose source uses two-column selectable cards like Unify's "Companies / People" cards in `186`: Decagon, Sierra, Intercom, Custom API. Choose actions is a table like `190`'s field mapping: action from the vendor on the left, Warg action type on the right, with an arrow icon column between them.

**Agent detail page**, matching `201`:
- Detail header: back chevron, agent avatar 40px, name in 18/500, vendor chip, star. Under it in 14 `ink-secondary`: model version, owner, connected date, separated by vertical dividers. Right side: an "Active" label with a toggle, an outline "Edit" button, and a menu button, exactly like Unify's top right.
- Toolbar row with dropdown pills: Action type, Period (Last 30 days).
- Metric strip on `bg-sunken`, padded 24px 32px, holding metric cards exactly like `201`: each card is `bg-panel`, 1px border, 8px radius, 16px padding, with a 15/500 label, a 16px icon before it and a help icon after it, the value in 22/28, and a 14 line under it with the first number at weight 500 ("205 of 212 approved"). Group related cards in one parent card with nested sub-cards, as Unify groups "Reply rate" with "Positive" and "Positive + Objection": Autonomy (with sub-cards Decided by policy, Decided by people), Approved unchanged, Bad outcomes, Reversed.
- **Limit suggestion banner** above the metric strip when one exists, styled as the info banner from `05-policies/210`: `accent-soft` background, `accent-border`, 8px radius, a 16px icon, the text "Raise the refund limit from $500.00 to $1,000.00? You approved 94 of 96 refunds in that range in the last 60 days without changes, and none had a bad outcome." On the right: an underlined "Review evidence" link that opens Decisions pre-filtered, an outline "Dismiss", and a black "Raise limit". Raising opens a confirm dialog, then a toast: "Limit raised. Refunds over limit is now version 5."
- Tabs, like Unify's "Enrollments / Steps / Outbox / Replies": Limits, Decisions, Policies, Settings.
- Limits tab, matching `203`: one bordered row per action type, each showing the action type with its icon on the left, and on the right a row of small stats with labels: Automatic limit, Decided, Approved, Changed, Rejected, Bad outcomes. A pencil icon edits the limit inline.
- Decisions tab: the Decisions table filtered to this agent.
- Pausing: turning off the toggle opens the dialog from `206`: title "Pause Support agent?", body "It will stop taking actions. New actions it proposes will wait in Approvals until you resume it.", buttons "Cancel" and "Pause agent". After pausing, the header shows "Paused" with the toggle off and a toast "Support agent paused.", as in `207`.

### 7.6 Policies

References: `05-policies/208`, `210`, `212`, `213`, `64`, and Unify's sequence list `04-agents/214` for the list.

**List page:** header row "Policies", divider, "4 policies", black button "New policy". Content on `bg-section` with row cards like the Agents list: policy name in 15/500 and a "Draft changes" neutral chip when relevant; under it "Applies to Support agent, Sales agent" in 14 `ink-secondary`. Metric columns: Version, Decided automatically, Sent to people, Blocked (30 days). On the right, "Published by Priya Raman, Oct 12" in 14 `ink-secondary` and a menu button.

**Policy editor**, matching `210` exactly in structure:
- Top bar, 52px: back chevron, policy name in 15/500 with a pencil icon to rename, a status chip (Draft or Published). Right: the save state ("Saving" with spinner, then "Saved") in 15 `ink-secondary` and a black "Publish" button, 36px tall.
- Second row, 48px: tabs on the left (Editor, Versions, Settings) with the 2px underline, and centered stats like Unify's "Total steps 4  Days to complete 13  Automation 75%": "Conditions 3", "Agents 2", "Decided automatically 71%". Labels in `ink-secondary`, values in `ink`.
- Body split 50/50 with a vertical border.
- Left pane, `bg-panel`, 32px padding: a 44px subheader showing what is selected ("Condition 2  Amount") with a close button, then the form for the selected item, styled like Unify's step form: a 40px circle icon with title and description, then labeled fields in rows (Applies to, Action type, Field, Operator, Value, Outcome). At the top of the left pane when nothing is selected: the policy as one plain sentence in a textarea, 15/22, which stays in sync with the conditions: "Refunds over $500.00 need approval from a support lead. Refunds over $5,000.00 are blocked."
- Right pane, `bg-section` with the dot grid: a vertical flow exactly like Unify's step timeline. Nodes are white cards, 8px radius, 380px wide, connected by a 1px vertical line, with 24px circular "+" buttons between nodes. A trigger node at the top ("A Support agent proposes a refund"), condition nodes ("Amount is over $500.00"), and outcome nodes shown as pills like Unify's "Wait 4 Days" pill ("Send to Support leads", "Block"). Clicking a node selects it and fills the left pane.
- "+" opens the palette from `208`: a list of bordered rows, each an icon, a 15/500 title, and a 14 description: Condition, Send to a person or team, Approve a safer version, Block, Approve automatically.
- When there are unpublished changes, the banner from `210` sits at the top of the right pane: "This policy has unpublished changes." with an underlined "Discard draft" and an outline pill "See published version".
- When the draft affects waiting items, show the inline notice from `64`: "Publishing will re-check 3 actions waiting in Approvals."
- Publish opens the dialog from `212`: title "Publish changes", body "Publish version 5 of Refunds over limit? New actions will use it immediately. 3 waiting actions will be checked again.", two equal-width buttons in the footer, "Cancel" outline and "Publish" black, exactly as Unify lays out its footer. Then the toast from `213`: "Published. Refunds over limit is now version 5."
- Versions tab: a table of versions with version number, published by (avatar and name), date, and a one-line summary. Clicking a row shows a side-by-side diff of the policy sentence and conditions, with removed text struck through in the Rejected color and added text in the Approved color.

### 7.7 Settings

References: everything in `06-settings/`.

Settings replaces the panel content with Unify's two-column settings layout from `244`: a 200px settings nav on the left inside the panel, with a right border, and a centered content column, max width 640px, on the right.

Settings nav groups, with 13px `ink-secondary` group labels exactly like Unify's "Personal settings", "Workspace", "Integrations": Personal (Profile, Notifications, Delegation), Workspace (General, Team), Connections (Agents, Integrations).

Content pattern for every settings page, copied from `244`: page title in 18/500, description in 15 `ink-secondary`, a 1px divider, then sections each with a 16/500 title, a 14 description, and a bordered group of rows.

**Profile:** match `244` (view mode) and `253` (edit mode). View mode shows a 56px avatar with name and email beside it, then a bordered list of rows (icon, label, value or an underlined "Add" link): Title, Team, Location, Time zone. An outline "Edit" button at the top right of the section switches to edit mode with "Save" (black) and "Cancel". Upload photo opens the crop dialog from `254`: a 240px circular crop preview, a zoom slider, and "Cancel" and "Apply".

**Notifications:** match `262`. A Slack connection row at the top, then a bordered table with columns Slack, In app, Email and rows: Approvals assigned to me, Approvals close to timing out, Limit suggestions, Policy published, Weekly summary. Checkboxes in each cell.

**Delegation** (new, built in the same style): a section "When you are away" with a person picker, start date, end date, an optional note, and "Save". When active, a neutral banner at the top of Approvals reads "Your approvals go to Daniel Okafor until Fri, Oct 23." with an underlined "End now" link, and the sidebar profile row shows "Away until Fri" under the name.

**Team:** match `276` and `275`. Header with "Invite" black button, tabs "Members" and "Pending", a search and role filter, then a table of name (avatar), email, role select (Admin, Approver, Auditor). Invite opens the dialog from `275`: emails field, role select, "Cancel" and "Send invites".

**Integrations:** match `250`. Search at top, then groups with 13px labels: Agent sources (Decagon, Sierra, Intercom, Custom API), Notifications (Slack), Systems of record (Stripe, Shopify, Salesforce, Zendesk, NetSuite). Each is a bordered row with a 32px logo slot, name in 15/500, a 14 description, and on the right either an outline "Connect" button or a green "Connected" label with a chevron.

## 8. Shared patterns

- **Toasts**, matching `05-policies/213`: bottom right, 24px from the panel edges, 360px wide, 8px radius, the status tint background with its border, a 16px filled status icon, title in 15/500, body in 14 `ink-secondary`, close button top right. Auto-dismiss after 5 seconds, paused on hover. Actions like Undo are underlined text buttons.
- **Confirm dialogs**, matching `07-shared-patterns/103` and `05-policies/212`: 420px wide, 12px radius. Header row with the title in 15/500 and a close button, divider, body with a question in 15/500 and one sentence in 15 `ink-secondary`, divider, footer with two equal-width 40px buttons. Destructive confirms use a Rejected-colored filled button.
- **Side sheets**, matching `183`: slide in from the right, 480px, full height over a scrim, with a header (title, close), scrollable body, and a footer (Back or Cancel on the left, primary on the right).
- **Wizards**, matching `186` and `190`, as described in 7.5.
- **Empty states**, matching Unify's left-aligned pattern in `07-shared-patterns/105` and `180`: on the left, a Newsreader 28 headline on two lines, a 15 `ink-secondary` description, and one button; on the right, a faded, non-interactive preview of what the page will look like once it has data (a few sample rows at 40% opacity). Agents empty: "Connect your first agent." Policies empty: "Write your first policy." Decisions empty: "Decisions will appear here." For filter results with no matches, use the small centered pattern from `166`.
- **Menus**, matching `03-decisions/159`: 8px radius, 1px border, shadow from 5.6, 4px padding, 34px items with a 16px icon, 8px gap, submenus opening to the right with a chevron, an optional search field at the top of a submenu, and a check mark on selected options.
- **Banners**, matching `05-policies/210`: full width of their container, 8px radius, 12px 16px padding, tinted with a 1px border, a 16px icon, 15px text, and actions on the right.
- **Tooltips**: `ink` background, `bg-panel` text, 13px, 6px radius, 6px 8px padding, 400ms delay.

## 9. Data model

`lib/types.ts`:

```ts
type Vendor = "Decagon" | "Sierra" | "Intercom" | "In-house";

type ActionType =
  | "refund" | "store_credit" | "goodwill_payment"
  | "discount" | "purchase_order" | "access_grant" | "email_send";

type User = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "approver" | "auditor";
  title: string;
  team: string;
  avatarUrl?: string;
  delegateTo?: { userId: string; until: string };
};

type Agent = {
  id: string;
  name: string;               // "Support agent"
  vendor: Vendor;
  modelVersion: string;       // "2026-09-30"
  ownerId: string;
  status: "active" | "paused";
  connectedAt: string;
  watching: boolean;
  limits: { actionType: ActionType; autoLimit: number; currency: string }[];
};

type Action = {
  id: string;                 // "act_9F2K1"
  agentId: string;
  type: ActionType;
  summary: string;            // "Refund $2,000.00 to Dana Whitfield"
  amount?: number;
  currency?: string;
  subject: string;            // customer, supplier, employee, or audience
  fields: { label: string; value: string }[];
  reasoning: string;          // the agent's own explanation
  evidence: { label: string; system: string; ref: string }[];
  reversibility: { reversible: boolean; windowDays?: number; via?: string };
  saferOptions?: { label: string; description: string }[];
  requestedAt: string;
  timesOutAt?: string;
  assignedTo?: string;        // user id
};

type DecisionStatus =
  | "waiting" | "approved" | "approved_with_changes"
  | "rejected" | "blocked" | "reversed";

type Decision = {
  id: string;                 // "dec_4Q8M2"
  actionId: string;
  status: DecisionStatus;
  decidedBy?: { kind: "user"; userId: string } | { kind: "policy"; policyId: string };
  policyId: string;
  policyVersion: number;
  reason?: string;
  changes?: string;
  decidedAt?: string;
  outcome?: { status: "good" | "bad" | "pending"; note: string; checkedAt: string };
  timeline: { at: string; text: string; links?: { label: string; href: string }[] }[];
  hash: string;
};

type PolicyNode =
  | { id: string; kind: "trigger"; text: string }
  | { id: string; kind: "condition"; field: string; operator: string; value: string }
  | { id: string; kind: "outcome"; outcome: "approve" | "safer" | "route" | "block"; target?: string };

type Policy = {
  id: string;
  name: string;
  sentence: string;
  appliesTo: string[];        // agent ids
  nodes: PolicyNode[];
  publishedVersion: number;
  hasDraft: boolean;
  waitingAffected: number;
  versions: { version: number; publishedBy: string; publishedAt: string; summary: string }[];
};

type LimitSuggestion = {
  id: string;
  agentId: string;
  actionType: ActionType;
  from: number;
  to: number;
  evidence: { approved: number; total: number; badOutcomes: number; days: number };
};
```

## 10. Mock data

One fictional company: **Fieldstone**, a mid-size online home goods retailer. The data must look real so the screens can be judged properly.

- Users: Priya Raman (controller, admin, the signed-in user), Maya Chen (support lead, approver), Daniel Okafor (sales manager, approver), Tom Becker (IT admin, approver), Leah Novak (compliance, auditor).
- Agents: Support agent (Decagon): refunds, store credit, goodwill payments. Sales agent (In-house): discounts. Procurement agent (In-house): purchase orders. IT agent (Sierra): system access. Marketing agent (In-house): email campaigns.
- Approvals: 9 waiting actions across the agents with varied amounts, wait times from 2 minutes to 3 hours, and two close to timing out.
- Decisions: at least 150, spread over 60 days and across every status, so tabs, filters, grouping, and empty results can all be tested.
- Policies: 4, one with an unpublished draft that affects 3 waiting actions.
- One pending limit suggestion on the Support agent.

Examples of waiting actions:
- "Refund $2,000.00 to Dana Whitfield"
- "Give 35% discount to Brightline Hotels on a $48,000.00 order"
- "Place purchase order for $62,400.00 with Arden Textiles"
- "Grant payroll system access to Sam Ortiz"
- "Send spring sale email to 1,940,000 customers"

## 11. Copy rules

- Plain, active sentences. Name actions by what happens: Approve, Pause agent, Publish, Raise limit.
- An action keeps its name all the way through: the Publish button leads to a "Published" toast.
- Errors say what happened and how to fix it. No apologies.
- No em dashes, en dashes, middle dots, arrows in text, or emoji.
- Never label things "AI". Say what the agent did.

## 12. Build order

1. Tokens, fonts, and primitives in `components/ui/`, with a `/dev/ui` page that shows every primitive in light and dark.
2. App shell: sidebar, panel frame, header row, avatar menu, command dialog, toasts.
3. Approvals.
4. Decisions with the drawer.
5. Agents list, detail, wizard.
6. Policies list and editor.
7. Settings.
8. Sign in and first-run setup.

After each step, run the review in section 13 before moving on.

## 13. Review and definition of done

**Fidelity review, for every screen:** take a screenshot of the Warg screen at 1440 x 900 and put it next to its reference image. Check that:
- The same regions exist in the same places with the same proportions (panel frame, header row, toolbar row, column widths, canvas, floating bar).
- Spacing, row heights, control heights, and type sizes match section 5.6 and 5.5 within 2px.
- Hierarchy reads the same at a glance: what is darkest, what is largest, where the eye lands first.
- Nothing is heavier than Unify: no extra borders, no extra colors, no shadows on cards, no bolder text.
If any of these fail, fix it before moving on.

**Done means:**
- Every screen in section 3 exists, works on mock data, and has no console errors.
- Light and dark themes work and switch from the avatar menu.
- Approvals is fully usable with the keyboard alone.
- Works from 1024px wide up. Below 768px the sidebar becomes a drawer and Approvals shows the queue, with the review card opening full screen.
- A search of the source finds no U+2014, U+2013, or U+00B7 characters in UI strings.
- No component contains a raw hex value. No `animate-pulse`, `animate-ping`, `bg-gradient`, or `shadow` classes on cards or rows.
- `npm run build` and `npm run lint` pass.

## 14. Reference index

| Folder | Files | Use for |
|---|---|---|
| `01-sign-in-and-onboarding` | 279, 281, 286, 287, 13, 16 | Auth split layout, form sizes, password step, verify code, onboarding card, setup checklist |
| `02-approvals` | 48, 59, 60, 62, 29, 111 | Master layout for Approvals, selected item, decided state, floating bar, choice cards, context banner |
| `03-decisions` | 178, 107, 159, 168, 153, 166, 134, 136, 233 | Header and toolbar rows, table density, grouped rows, nested filters, display menu, saved views, empty results, drawer, timeline, export toast |
| `04-agents` | 214, 201, 203, 206, 207 | Row cards with metric columns, detail header, metric strip, per-action rows, pause flow |
| `05-policies` | 208, 210, 212, 213, 64 | Add palette, editor layout and draft banner, publish dialog, toast, notice for affected items |
| `06-settings` | 236, 237, 244, 253, 254, 262, 276, 275, 250 | Account menu and theme select, settings layout, profile view and edit, photo crop, notification matrix, team, invite, integrations |
| `07-shared-patterns` | 186, 190, 183, 103, 105, 180, 238, 241 | Wizard, side sheet, confirm dialog, empty states with faded previews, dark mode |
| `08-later-phase` | 24, 40, 229 | Not in this build; also the model for the Approvals empty-state greeting (24) |

File names start with the original Mobbin screen number, then a short description of what to look at.
