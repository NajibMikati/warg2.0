"use client";

import { createContext, useContext } from "react";

// Overlays render inside the framed panel so the scrim never covers the sidebar.
// Outside the app shell (auth pages, /dev/ui) they fall back to document.body.
const PortalContainerContext = createContext<HTMLElement | null>(null);

export const PortalContainerProvider = PortalContainerContext.Provider;

export function usePortalContainer() {
  return useContext(PortalContainerContext) ?? undefined;
}
