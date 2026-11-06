import type { MetadataRoute } from "next";
import { HOME_DESCRIPTION, SITE_NAME } from "@/lib/seo";

/** Installs and home-screen shortcuts open the approvals queue, the page people come back to. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: HOME_DESCRIPTION,
    start_url: "/approvals",
    display: "standalone",
    background_color: "#f2f1ee",
    theme_color: "#f2f1ee",
    icons: [{ src: "/brand/warg-mark.png", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
