"use client";

import { Popover as P } from "radix-ui";
import { forwardRef } from "react";
import { cn } from "@/lib/cn";
import { floatingSurface } from "./menu-styles";
import { usePortalContainer } from "./portal";

export const Popover = P.Root;
export const PopoverTrigger = P.Trigger;
export const PopoverAnchor = P.Anchor;
export const PopoverClose = P.Close;

export const PopoverContent = forwardRef<HTMLDivElement, React.ComponentProps<typeof P.Content> & { width?: number }>(
  function PopoverContent({ className, sideOffset = 4, width, style, ...props }, ref) {
    const container = usePortalContainer();
    return (
      <P.Portal container={container}>
        <P.Content
          ref={ref}
          sideOffset={sideOffset}
          collisionPadding={8}
          className={cn(floatingSurface, "p-0", className)}
          style={{ width, ...style }}
          {...props}
        />
      </P.Portal>
    );
  },
);
