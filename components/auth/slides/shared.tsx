import { cn } from "@/lib/cn";

/** A mockup card: real surfaces, the dialog shadow, and a radius that matches the product. */
export function MockCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("overflow-hidden rounded-dialog border border-border bg-panel text-ink shadow-dialog", className)}>{children}</div>;
}

/** Vendor color rule class for an agent's vendor. */
export const vendorRule: Record<string, string> = {
  decagon: "bg-vendor-decagon",
  sierra: "bg-vendor-sierra",
  intercom: "bg-vendor-intercom",
  in_house: "bg-vendor-in_house",
};
