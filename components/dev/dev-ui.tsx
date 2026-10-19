"use client";

import dynamic from "next/dynamic";
import { Gallery } from "./gallery";
import { Toaster } from "@/components/ui";

// Leva never ships: the import only exists in development builds.
const TokenTuner =
  process.env.NODE_ENV === "development" ? dynamic(() => import("./token-tuner"), { ssr: false }) : () => null;

export function DevUI() {
  return (
    <>
      <Gallery />
      <Toaster />
      <TokenTuner />
    </>
  );
}
