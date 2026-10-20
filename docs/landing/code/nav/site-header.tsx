"use client";

/**
 * Warg site header. Spec: 02-NAVBAR.md. Styles: site-header.css.
 * Swap <a> for next/link <Link> in the build; plain anchors keep this reference dependency-free.
 */
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { LogoMoment } from "./logo-moment";
// Use the app's current logo component here (the new Warg logo). This placeholder keeps the reference standalone.
function WargLogo() {
  return <span className="site-header__logo-placeholder">Warg</span>;
}

type NavLink = { label: string; href: string; external?: boolean };
type NavItem = { label: string; href: string; menu?: NavLink[]; rows?: number };

export const NAV: NavItem[] = [
  {
    label: "Product",
    href: "/product",
    rows: 7,
    menu: [
      { label: "Approvals", href: "/product/approvals" },
      { label: "Agents", href: "/product/agents" },
      { label: "Customers", href: "/product/customers" },
      { label: "Audits", href: "/product/audits" },
      { label: "Policies", href: "/product/policies" },
      { label: "Slack app", href: "/product/slack" },
      { label: "Developer API", href: "/docs/api" },
    ],
  },
  { label: "Customers", href: "/customers" },
  { label: "Pricing", href: "/pricing" },
  {
    label: "Resources",
    href: "/docs",
    rows: 4,
    menu: [
      { label: "Docs", href: "/docs" },
      { label: "Changelog", href: "/changelog" },
      { label: "Blog", href: "/blog" },
      { label: "Security", href: "/security" },
      { label: "Help", href: "https://help.warg.ai", external: true },
      { label: "Status", href: "https://status.warg.ai", external: true },
      { label: "Careers", href: "/careers" },
      { label: "Contact", href: "/contact" },
    ],
  },
];

const OPEN_DELAY = 60;
const CLOSE_DELAY = 120;

function Caret() {
  return (
    <span className="site-nav__caret" aria-hidden>
      <svg viewBox="0 0 10 10" width={10} height={10}>
        <path d="M2.5 4 5 6.5 7.5 4" fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [sheetSection, setSheetSection] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const baseId = useId();

  const schedule = useCallback((fn: () => void, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(fn, ms);
  }, []);

  // Moving straight from one menu to another switches instantly, no close and reopen.
  const enter = (label: string) => {
    if (open && open !== label) {
      window.clearTimeout(timer.current);
      setOpen(label);
    } else {
      schedule(() => setOpen(label), OPEN_DELAY);
    }
  };
  const leave = () => schedule(() => setOpen(null), CLOSE_DELAY);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest(".site-nav")) setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = sheet ? "hidden" : "";
    if (!sheet) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setSheet(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheet]);

  const onButtonKey = (e: KeyboardEvent<HTMLButtonElement>, item: NavItem) => {
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen(item.label);
      requestAnimationFrame(() => {
        document.querySelector<HTMLAnchorElement>(`#${CSS.escape(`${baseId}-${item.label}`)} a`)?.focus();
      });
    }
    if (e.key === "Escape") setOpen(null);
  };

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>, item: NavItem) => {
    const links = Array.from(e.currentTarget.querySelectorAll<HTMLAnchorElement>("a"));
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      links[(i + 1) % links.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      links[(i - 1 + links.length) % links.length]?.focus();
    } else if (e.key === "Escape") {
      setOpen(null);
      document.querySelector<HTMLButtonElement>(`[aria-controls="${baseId}-${item.label}"]`)?.focus();
    }
  };

  return (
    <>
      <header className="site-header">
        <div className="site-header__inner landing-container">
          <a href="/" className="site-header__brand" aria-label="Warg home">
            <LogoMoment>
              <WargLogo />
            </LogoMoment>
          </a>

          <nav className="site-nav" aria-label="Main">
            <ul className="site-nav__list">
              {NAV.map((item) => (
                <li
                  key={item.label}
                  className="site-nav__item"
                  data-open={open === item.label ? "true" : "false"}
                  onPointerEnter={(e) => item.menu && e.pointerType === "mouse" && enter(item.label)}
                  onPointerLeave={(e) => item.menu && e.pointerType === "mouse" && leave()}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null) && open === item.label) setOpen(null);
                  }}
                >
                  {item.menu ? (
                    <>
                      <button
                        type="button"
                        className="site-nav__btn"
                        aria-expanded={open === item.label}
                        aria-controls={`${baseId}-${item.label}`}
                        onClick={() => setOpen(open === item.label ? null : item.label)}
                        onKeyDown={(e) => onButtonKey(e, item)}
                      >
                        {item.label}
                        <Caret />
                      </button>
                      <div
                        id={`${baseId}-${item.label}`}
                        className="site-subnav"
                        onKeyDown={(e) => onMenuKey(e, item)}
                      >
                        <div className="site-subnav__card" style={{ ["--rows" as string]: item.rows ?? 8 }}>
                          {item.menu.map((link) => (
                            <a key={link.label} href={link.href} className="site-nav__link" tabIndex={open === item.label ? 0 : -1}>
                              {link.label}
                              {link.external ? <span className="site-nav__ext">↗</span> : null}
                            </a>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <a href={item.href} className="site-nav__btn">
                      {item.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="site-header__actions">
            {!signedIn ? (
              <a href="/sign-in" className="site-header__signin">
                Sign in
              </a>
            ) : null}
            <a href="/demo" className="pill pill--outline">
              Book a demo
            </a>
            <a href={signedIn ? "/approvals" : "/sign-up?source=header"} className="pill pill--filled">
              {signedIn ? "Open Warg" : "Run free audit"}
            </a>
            <button
              type="button"
              className="site-header__menu-btn"
              aria-label={sheet ? "Close menu" : "Open menu"}
              aria-expanded={sheet}
              aria-controls={`${baseId}-sheet`}
              onClick={() => setSheet(!sheet)}
            >
              <i />
              <i />
            </button>
          </div>
        </div>
      </header>

      <div id={`${baseId}-sheet`} className="mobile-sheet" data-open={sheet ? "true" : "false"} aria-hidden={!sheet}>
        <nav aria-label="Mobile">
          {NAV.map((item, i) =>
            item.menu ? (
              <div key={item.label}>
                <button
                  type="button"
                  className="mobile-sheet__link"
                  style={{ ["--i" as string]: i }}
                  aria-expanded={sheetSection === item.label}
                  onClick={() => setSheetSection(sheetSection === item.label ? null : item.label)}
                >
                  {item.label}
                </button>
                <div className="mobile-sheet__sub" data-open={sheetSection === item.label ? "true" : "false"}>
                  <div>
                    {item.menu.map((link) => (
                      <a key={link.label} href={link.href}>
                        {link.label}
                        {link.external ? " ↗" : ""}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <a key={item.label} href={item.href} className="mobile-sheet__link" style={{ ["--i" as string]: i }}>
                {item.label}
              </a>
            ),
          )}
        </nav>
        <div className="mobile-sheet__ctas">
          <a href="/sign-up?source=mobile-menu" className="pill pill--filled">
            Run free audit
          </a>
          <a href="/demo" className="pill pill--outline">
            Book a demo
          </a>
        </div>
      </div>
    </>
  );
}
