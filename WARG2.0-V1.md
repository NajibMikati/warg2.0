# Warg 2.0, version 1

Warg is a control platform for AI agents. When a support, sales, phone, or IT agent wants to do something that touches money, customers, or access, Warg checks it against your policies first. It then lets the action run, changes it, sends it to a person, or blocks it. Every outcome lands on a permanent record.

This package holds the complete version 1 of the Warg dashboard, as built and shipped on October 19, 2026.

- Live site: https://warg2.vercel.app
- Source: https://github.com/NajibMikati/warg2.0, on the main branch
- Every push to main now deploys to the live site automatically.

## What is in this package

| Folder | What it holds |
| --- | --- |
| `app/` | Every page and route, using the Next.js 16 App Router |
| `components/` | The interface, grouped by page (approvals, decisions, agents, policies, customers, audits, settings, auth, shell) plus the shared `ui/` kit |
| `lib/` | Demo data, the persisted app store, formatting, keyboard helpers, and brand logos |
| `public/logos/` | Real logos for 40 integrations |
| `warg-dashboard-references/` | The original brief, the addendum, the Unify reference screenshots, the patterns study, and the decisions log |
| `review/` | Screenshots taken after every build step and every review pass |

## Run it locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Run `npm run build` and `npm run lint` before shipping; both pass cleanly.

## The pages

| Page | What it does |
| --- | --- |
| Approvals | The queue of agent actions waiting for a person. Review the evidence and the policy that held each one, then approve, change, or reject from the keyboard in under 10 seconds. |
| Decisions | The full record of every decision, by agents and by people. Filter it, group it, save views, open any record in a drawer, and export it. |
| Customers | Every customer agents have acted on. Each customer page tells one story across vendors: metrics, a timeline of every agent action, and what is still open. |
| Agents | Every connected agent with its status and limits. Connect new agents with a wizard, pause an agent, or change its limits. |
| Policies | Plain-English policies, written as a sentence and as steps. Drag steps to reorder them, publish versions, and create new policies. |
| Audits | Money matched against systems of record, flagged customer actions, overdue commitments, data access, monthly reports, and sign-off. |
| Settings | Profile with photo crop, notifications, delegation, workspace, team and invites, and 40 integrations. |
| Sign up and sign in | Sign up, sign in, password reset, email verification code, profile setup, and guided setup. |

## How we built it

**1. Learning first.** Before any code, we studied the brief, the addendum, and the Unify reference screenshots. We wrote down the patterns worth borrowing (PATTERNS.md) and every design decision (DECISIONS.md). Unify's logo and copy were never used.

**2. Ten build steps.** Each step was built, reviewed with screenshots and accessibility checks, committed, and pushed:

1. Design foundation: color tokens, type, spacing, and the component kit
2. App shell: sidebar, panel, avatar menu, search, and toasts
3. Approvals: queue, review card, and keyboard decisions
4. Decisions: record, filters, grouping, drawer, and export
5. Agents: list, detail page, connect wizard, pause, and limits
6. Policies: list and editor with sentence, steps, publish, and versions
7. Customers: list and the full customer page
8. Audits: money, customers, commitments, data access, reports, and sign-off
9. Settings: every section
10. Sign in, password reset, verification, onboarding, and guided setup

**3. Design direction from the owner.**
- New researched colors: a warm stone base with a petrol blue accent.
- Rounder corners throughout.
- Light and dark themes, both meeting WCAG AA contrast.

**4. Refinement passes.**
- State is saved in the browser and stays in sync across tabs. Decisions, saved views, profile edits, new policies, invites, and setup progress all survive a reload.
- Real brand logos for 40 integrations, with no letter monograms anywhere. People get round, Apple-style avatars. Agents get app-icon tiles with a glyph for their role.
- A professional product tour in three chapters (Approvals, Customers, Audits). It moves across real pages and waits for you to make a real decision. It ends by opening guided setup.
- Guided setup has four steps: connect an agent, publish a policy, invite approvers, and connect Slack. Each step ticks itself off when you actually do it.
- A line-by-line code audit fixed the following:
  - Keyboard shortcut conflicts.
  - A hard-coded audits count.
  - Workspace names that ignored the signed-in account.
  - Dead code, now removed.
- The sign-up and profile screens were redesigned:
  - A framed product showcase replaces the black side panel.
  - Every field has a visible label.
  - Profile setup shows a live preview of your new workspace.

**5. Shipping.** The site is deployed on Vercel and connected to GitHub, so every push to main goes live on its own.

## Rules the product follows

- No em dashes, en dashes, or middle dots.
- No emoji, sparkle icons, or arrows in button text.
- No pulsing or looping animation, and reduced motion is respected.
- No gradients, except avatars.
- No shadows on cards or rows.
- No all-caps labels.
- No raw color values in components; every color comes from a theme token.
- Every page passes axe accessibility checks in both themes with no console errors.

## Tech stack

- Next.js 16, React 19, TypeScript in strict mode, and Tailwind CSS 4.
- Radix UI for menus, dialogs, and selects.
- cmdk for the command menu, sonner for toasts, and react-virtuoso for long tables.
- dnd-kit for dragging policy steps, input-otp for the verification code, and Number Flow for animated counts.
- Lucide icons and Simple Icons for brand marks.
- Hanken Grotesk, Newsreader, and IBM Plex Mono fonts.

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| J and K | Move through the queue or the record |
| A | Approve |
| R | Reject |
| E | Change the action before approving |
| X | Select for bulk approval |
| G then A, D, C, or U | Go to Approvals, Decisions, Customers, or Audits |
| G then G | Go to Agents |
| / | Search the table |
| Cmd K | Search and commands |
| ? | Show all shortcuts |

## Commit history

| Commit | What it did |
| --- | --- |
| 5e4f1da | Step 1: design foundation |
| f31c175 | Step 2: app shell |
| 8d76f53 | Step 3: Approvals |
| c047f07 | Step 4: Decisions |
| 2fecf86 | Step 5: Agents |
| 5961891 | Step 6: Policies |
| 5468efe | Step 7: Customers |
| 650665d | Step 8: Audits |
| d165bb7 | Step 9: Settings |
| 725618d | Step 10: Sign in and onboarding |
| 8b30faa | Final review pass |
| 6d490ae | Refine: multi-tab state, sign up, tour, avatars, logos |
| fcc4ec4 | Real logos for 40 integrations |
| e4b9855 | Audit pass and professional tour |
| 6ebaf5e | Sign up and profile redesign |
| 42805f9 | Verified automatic deploys from GitHub |

## What version 2 could add

- A real backend and real sign-in. Today all data is demo data saved in your browser.
- Live connections to the agent vendors and payment systems.
- Saving team roles and the notification matrix, which reset on reload today.
