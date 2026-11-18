/**
 * The product pages, in the plain voice of Cursor's: a title that says what it does, one sentence, then the real app at
 * work (components/landing/product). No slogans, and no sentence longer than it needs to be.
 */
import type { PanelTone } from "@/components/landing/motion/panel";
import type { TourName } from "@/components/landing/tours";
import { type PersonKey } from "@/lib/mock/landing";
import { SHOWCASE } from "@/lib/tasks";

export type ProductSlug = "shadow" | "grading" | "verdicts" | "reports";

export type ProductPage = {
  slug: ProductSlug;
  name: string;
  /** The page's title in search results and share cards, under the "%s | Warg" template. */
  seoTitle: string;
  /** The page's description in search results and share cards, under 155 characters. */
  description: string;
  title: string;
  sub: string;
  /** The page's own next step, under the title and again at the end. Left out, the title goes straight into the product. */
  cta?: { label: string; href: string };
  /** Opens beside the window instead of above it: what the story shows, in a panel of its own. */
  beside?: { title: string; line: string; example?: string };
  /** Says plainly what is not running on a real workspace yet. */
  earlyAccess?: string;
  /** Docs pages that go deeper, by slug. */
  learn: string[];
  /** The live app under the title: which page it opens and which story it plays, unlike any on the landing page. */
  window: { src: string; tour: TourName; poster?: string; tone: PanelTone; label: string; person: PersonKey };
  /** Questions and answers, where a page has questions worth answering. */
  faq?: { q: string; a: string }[];
  /** The page's last line, above its button. */
  close: string;
};

/** Each live window is driven by the person whose job it is: the controller, a support lead, compliance, and so on. */
export const productPages: ProductPage[] = [
  {
    slug: "shadow",
    cta: { label: "Start with historical data →", href: "/contact?source=shadow" },
    learn: ["first-verdict"],
    seoTitle: "Shadow mode for AI agents",
    description: "Run AI agents alongside your team on live work. Every action is captured and simulated, and nothing reaches a customer or a live system.",
    name: "Shadow mode",
    title: "Run agents on live work without touching production",
    sub: "Every action is captured and simulated. Nothing reaches a customer or a live system.",
    window: { src: `/cases/${SHOWCASE.aiWrong}`, tour: "beside", tone: "sage", label: "One damage claim handled twice: the team's steps and the AI's captured steps side by side, against what really happened.", person: "maya" },
    faq: [
      { q: "Can the AI's actions reach a customer?", a: "No. Every action the AI tries is recorded on its case and answered the way the real system would answer, and Warg sends it nowhere." },
      { q: "Do we have to connect a live system to start?", a: "No. Start with last month's closed cases, whose outcomes are already known. Live shadowing on new cases comes after." },
      { q: "Does the team change how it works?", a: "No. The team works each case as it does today. Warg reads what it did from the records it already keeps." },
    ],
    close: "Start with last month's data",
  },
  {
    slug: "grading",
    learn: ["first-verdict"],
    seoTitle: "Score AI agents against real outcomes",
    description: "Every agent decision is scored against what actually happened in your systems of record, including reversed refunds and reopened claims.",
    name: "Scoring",
    title: "Scored against real outcomes",
    sub: "Ground truth comes from your systems of record, so accuracy reflects what really happened.",
    window: { src: "/tasks/tsk_claims", tour: "failures", tone: "clay", label: "Damage claims, not yet: the AI below its bar, and the steps where it fails, with one claim opened to the step that differs.", person: "leah" },
    faq: [
      { q: "What counts as the right answer?", a: "What the business ended up with once the case closed: the refund that stood, the access that was kept, the claim as finally paid. Both the team and the AI are graded against it." },
      { q: "What if the team was wrong?", a: "Then the team's answer is graded wrong, and if the AI's matched the outcome it is graded right. These cases are often the most useful finding. Reports describe cases and teams, never individual people." },
      { q: "Which fields are graded?", a: "The ones you choose for each task, such as the decision and the amount, with a tolerance for amounts." },
    ],
    close: "Find failure points before go-live",
  },
  {
    slug: "verdicts",
    learn: ["first-verdict"],
    seoTitle: "Go-live readiness for AI agents",
    description: "Accuracy for every workflow, a statistically sound confidence bound, and a clear recommendation on when to automate.",
    name: "Readiness",
    title: "Know when a workflow is ready to automate",
    sub: "A clear go-live recommendation for every workflow, and what it takes to get there.",
    window: { src: "/tasks/tsk_invoices", tour: "needed", tone: "petrol", label: "Invoice matching, not yet: the rate seen, the lowest rate the evidence supports against the bar, and how many more cases would clear it.", person: "priya" },
    faq: [
      { q: "Why the lowest supported rate and not the average?", a: "The same rate on a few hundred cases and on tens of thousands are different claims. Warg says go only when the lowest rate the evidence supports clears your bar." },
      { q: "Who sets the bar?", a: "You do, for each task. A task that moves money usually needs a higher bar than one that does not." },
      { q: "What happens after go?", a: "The task can move to the AI, and the people who did it move to work that needs them. Warg's control engine can then keep the AI within limits, if you want it to." },
    ],
    close: "Automate what is ready",
  },
  {
    slug: "reports",
    learn: ["first-verdict"],
    seoTitle: "Audit-ready reports for AI agents",
    description: "Accuracy, evidence and methodology for every workflow in one report, ready for risk and compliance review.",
    name: "Reports",
    title: "Audit-ready reports",
    sub: "Accuracy, evidence and methodology in one document your risk team can sign.",
    window: { src: "/reports", tour: "verdict", tone: "stone", label: "Warg's report: which tasks are ready to hand over, which are not yet and what each would take, exported for a risk team to sign.", person: "priya" },
    faq: [
      { q: "What does the report hold?", a: "For each task: cases graded, how often the AI and the team were right by the same outcomes, the lowest supported rate against the bar, the verdict, and where the AI fails." },
      { q: "Does it name people?", a: "No. It describes cases and teams, never individuals." },
    ],
    close: "Bring evidence to every go-live decision",
  },
];

/** Where a page without a button of its own ends. */
export const productCta = { label: "Book a demo →", href: "/contact?source=product" };
