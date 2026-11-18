"use client";

import Link from "next/link";
import { Button } from "@/components/ui";

/** A kit button that goes somewhere. */
export function LinkButton({ href, icon, variant, children }: { href: string; icon?: React.ReactNode; variant?: "primary" | "outline" | "soft" | "ghost"; children: React.ReactNode }) {
  return (
    <Button asChild variant={variant}>
      <Link href={href}>
        {icon}
        {children}
      </Link>
    </Button>
  );
}
