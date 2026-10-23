import { cards } from "@/content/og";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = cards.templates.alt;

export default function Image() {
  return ogImage(cards.templates);
}
