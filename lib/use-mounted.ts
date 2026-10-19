import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** False during the server render and hydration, true after. No effect, no extra render. */
export function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}
