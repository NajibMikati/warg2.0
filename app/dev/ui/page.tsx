import type { Metadata } from "next";
import { DevUI } from "@/components/dev/dev-ui";

export const metadata: Metadata = { title: "Primitives" };

export default function DevUIPage() {
  return <DevUI />;
}
