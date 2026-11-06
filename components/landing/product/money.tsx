import { MiniGrid } from "./minis";

export function MoneySections() {
  return (
    <MiniGrid
      cards={[
        { id: "flow", title: "Caught the same day.", line: "What the agent asked, what Warg approved, and what was paid, side by side.", doc: "money-checks" },
        { id: "providers", title: "Works with how you pay.", line: "Stripe, Adyen, PayPal, your bank: connect the systems money moves through.", doc: "money/systems" },
      ]}
    />
  );
}
