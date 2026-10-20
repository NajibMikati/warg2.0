
/** The framed panel beside the setup steps, holding the live workspace preview. */
export function Showcase({ title, children, footer }: { title: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <aside aria-label="About Warg" className="sticky top-0 h-dvh w-1/2 shrink-0 p-3 max-lg:hidden">
      <div className="flex h-full flex-col overflow-hidden rounded-dialog border border-border dot-grid relative bg-section px-12 py-12">
        <p className="max-w-110 font-serif text-greeting font-medium text-ink">
          {title}
        </p>
        <div className="flex min-h-0 flex-1 items-center justify-center py-10">{children}</div>
        {footer}
      </div>
    </aside>
  );
}

export function AuthTitle({ children, sub, eyebrow }: { children: React.ReactNode; sub?: React.ReactNode; eyebrow?: React.ReactNode }) {
  return (
    <div className="mb-8">
      {eyebrow && <p className="mb-3 text-small text-ink-secondary">{eyebrow}</p>}
      <h1 className="font-serif text-auth font-medium text-ink">{children}</h1>
      {sub && <p className="mt-3 text-body text-ink-secondary">{sub}</p>}
    </div>
  );
}
