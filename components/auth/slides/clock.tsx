"use client";

import { createContext, useContext } from "react";

/**
 * The current slide's time in milliseconds, kept by the carousel. Each slide's demo reads its cues from this one
 * clock, so the demo, the progress bar, and the advance stay in step, and pausing the carousel pauses the demo.
 * Infinity means show the finished state (reduced motion).
 */
export const SlideClock = createContext(Infinity);
export const useSlideTime = () => useContext(SlideClock);
