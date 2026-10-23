import { OG_SIZE, OG_TYPE } from "@/lib/og";
import { homeOgImage } from "@/lib/og-home";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Warg: the control layer to approve, check and record every action your AI agents take, across Decagon, Sierra and Intercom.";

export default function Image() {
  return homeOgImage();
}
