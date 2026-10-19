import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge our custom type scale so `text-body` and `text-ink` never cancel each other.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["auth", "greeting", "metric", "title", "heading", "body", "small", "label", "micro", "avatar"] },
      ],
      rounded: [{ rounded: ["tiny", "control", "card", "dialog", "panel", "full"] }],
      shadow: [{ shadow: ["menu", "dialog", "bar"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
