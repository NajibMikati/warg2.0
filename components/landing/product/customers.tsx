import { MiniGrid } from "./minis";

export function CustomersSections() {
  return (
    <MiniGrid
      cards={[
        { id: "promises", title: "Every promise, tracked.", line: "From the message it was made in, until it is kept.", doc: "customers/promises" },
        { id: "export", title: "A privacy request in one export.", line: "Everything Warg recorded about a customer, in one file.", doc: "customers/privacy" },
      ]}
    />
  );
}
