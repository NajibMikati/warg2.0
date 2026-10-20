"use client";

import { useSyncExternalStore } from "react";

const PHONE = "(max-width: 767px)";

/** True below 768px. The server and first paint assume a wide screen. */
export function useIsPhone() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(PHONE);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
}
