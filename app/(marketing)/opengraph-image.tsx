import { OG_SIZE, OG_TYPE } from "@/lib/og";
import { homeOgImage } from "@/lib/og-home";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Warg: let your AI agents act. Warg will approve, check and record every dollar.";

export default function Image() {
  return homeOgImage();
}
