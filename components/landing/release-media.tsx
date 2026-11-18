import type { ChangelogEntry } from "@/content/changelog";
import { AutoVideo } from "./auto-video";

/** A release's recording, or, for a release shown as a still, the real app's screen in both themes. */
export function ReleaseMedia({ c }: { c: ChangelogEntry }) {
  if (c.video === false)
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/landing/screens/${c.still}-light.webp`} alt={`${c.title}: Warg's screen.`} loading="lazy" decoding="async" className="changelog-item__video dark:hidden" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/landing/screens/${c.still}-dark.webp`} alt="" aria-hidden loading="lazy" decoding="async" className="changelog-item__video hidden dark:block" />
      </>
    );
  return <AutoVideo src={`/changelog/${c.slug}.mp4`} poster={`/changelog/${c.slug}.jpg`} label={`${c.title}: a recording of the change in Warg.`} className="changelog-item__video" />;
}
