import { OG_SIZE, OG_TYPE } from "@/lib/og";
import { homeOgImage } from "@/lib/og-home";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Warg: every dollar your agents move, approved, checked and on the record.";

export default function Image() {
  return homeOgImage();
}
