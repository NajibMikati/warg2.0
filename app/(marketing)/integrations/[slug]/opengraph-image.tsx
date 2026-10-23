import { integrationCardFor } from "@/content/og";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export async function generateImageMetadata({ params }: { params: Promise<{ slug: string }> | { slug: string } }) {
  const { slug } = await params;
  return [{ id: "card", size: OG_SIZE, contentType: OG_TYPE, alt: integrationCardFor(slug).alt }];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return ogImage(integrationCardFor(slug));
}
