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
    cta: { label: "Start with last month →", href: "/contact?source=shadow" },
    learn: ["first-verdict"],
    seoTitle: "Shadow testing for AI on your real cases",
    description: "Warg runs your AI on real cases beside your team. Its actions are captured and answered, and never sent to a customer or a live system.",
    name: "Shadow",
    title: "Your AI on real cases, beside your team",
    sub: "Its actions are captured and answered, and never sent.",
    window: { src: `/cases/${SHOWCASE.aiWrong}`, tour: "beside", tone: "sage", label: "One damage claim handled twice: the team's steps and the AI's captured steps side by side, against what really happened.", person: "maya" },
    faq: [
      { q: "Can the AI's actions reach a customer?", a: "No. Every action the AI tries is recorded on its case and answered the way the real system would answer, and Warg sends it nowhere." },
      { q: "Do we have to connect a live system to start?", a: "No. Start with last month's closed cases, whose outcomes are already known. Live shadowing on new cases comes after." },
      { q: "Does the team change how it works?", a: "No. The team works each case as it does today. Warg reads what it did from the records it already keeps." },
    ],
    close: "Start with last month.",
  },
  {
    slug: "grading",
    learn: ["first-verdict"],
    seoTitle: "Grade AI by what really happened",
    description: "Each case is graded against its outcome, not a test set or the team's opinion. A reversed refund counts against whichever side got it wrong.",
    name: "Grading",
    title: "Graded by what happened",
    sub: "Not by a test set, and not by the team's opinion.",
    window: { src: "/tasks/tsk_claims", tour: "failures", tone: "clay", label: "Damage claims, not yet: the AI below its bar, and the steps where it fails, with one claim opened to the step that differs.", person: "leah" },
    faq: [
      { q: "What counts as the right answer?", a: "What the business ended up with once the case closed: the refund that stood, the access that was kept, the claim as finally paid. Both the team and the AI are graded against it." },
      { q: "What if the team was wrong?", a: "Then the team's answer is graded wrong, and if the AI's matched the outcome it is graded right. These cases are often the most useful finding. Reports describe cases and teams, never individual people." },
      { q: "Which fields are graded?", a: "The ones you choose for each task, such as the decision and the amount, with a tolerance for amounts." },
    ],
    close: "See where your AI fails, before it is live.",
  },
  {
    slug: "verdicts",
    learn: ["first-verdict"],
    seoTitle: "A go or not yet for every task",
    description: "For each task, how often the AI was right, the lowest rate the evidence supports, and a verdict: go, or not yet with what it would take.",
    name: "Verdicts",
    title: "Go, or not yet",
    sub: "With how many more cases it would take, or where the AI fails.",
    window: { src: "/tasks/tsk_invoices", tour: "needed", tone: "petrol", label: "Invoice matching, not yet: the rate seen, the lowest rate the evidence supports against the bar, and how many more cases would clear it.", person: "priya" },
    faq: [
      { q: "Why the lowest supported rate and not the average?", a: "The same rate on a few hundred cases and on tens of thousands are different claims. Warg says go only when the lowest rate the evidence supports clears your bar." },
      { q: "Who sets the bar?", a: "You do, for each task. A task that moves money usually needs a higher bar than one that does not." },
      { q: "What happens after go?", a: "The task can move to the AI, and the people who did it move to work that needs them. Warg's control engine can then keep the AI within limits, if you want it to." },
    ],
    close: "Know which work is ready.",
  },
  {
    slug: "reports",
    learn: ["first-verdict"],
    seoTitle: "A verdict your risk team can sign",
    description: "Every task's verdict in one report, with the evidence and how it was measured, ready for a risk or model review to sign.",
    name: "Reports",
    title: "A verdict you can sign",
    sub: "Every task, the evidence, and how it was measured.",
    window: { src: "/reports", tour: "verdict", tone: "stone", label: "Warg's report: which tasks are ready to hand over, which are not yet and what each would take, exported for a risk team to sign.", person: "priya" },
    faq: [
      { q: "What does the report hold?", a: "For each task: cases graded, how often the AI and the team were right by the same outcomes, the lowest supported rate against the bar, the verdict, and where the AI fails." },
      { q: "Does it name people?", a: "No. It describes cases and teams, never individuals." },
    ],
    close: "Hand over the work that is ready.",
  },
];

/** Where a page without a button of its own ends. */
export const productCta = { label: "Book a demo →", href: "/contact?source=product" };
