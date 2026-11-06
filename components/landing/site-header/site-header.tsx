"use client";

/**
 * Warg site header. Spec: 02-NAVBAR.md. Styles: site-header.css.
 * Swap <a> for next/link <Link> in the build; plain anchors keep this reference dependency-free.
 */
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { header, NAV, type NavItem } from "@/content/landing";
import { WargMark } from "@/components/brand/warg-mark";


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
  const float = useRef<HTMLLIElement>(null);
  const baseId = useId();

  /**
   * One pill floats behind the nav items and glides to whichever the pointer is on. Coming in from outside, it appears
   * where the pointer is instead of sliding in from the last item. Set on the element, so hovering never re-renders.
   */
  const floatTo = (el: HTMLElement, pointerType: string) => {
    const f = float.current;
    if (!f || pointerType !== "mouse") return;
    const shown = f.dataset.on === "true";
    if (!shown) f.dataset.instant = "true";
    const list = f.parentElement!.getBoundingClientRect();
    const at = el.getBoundingClientRect();
    f.style.setProperty("--x", `${at.left - list.left}px`);
    f.style.setProperty("--w", `${at.width}px`);
    f.dataset.on = "true";
    if (!shown) requestAnimationFrame(() => delete f.dataset.instant);
  };
  const floatOut = () => {
    if (float.current) float.current.dataset.on = "false";
  };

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

  const onButtonKey = (e: KeyboardEvent<HTMLElement>, item: NavItem) => {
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
          <Link href="/" className="site-header__brand" aria-label="Warg home">
            <span className="inline-flex items-center gap-2 text-ink">
              <WargMark size={22} />
              <span className="font-wordmark font-semibold leading-none" style={{ fontSize: 21, letterSpacing: "-0.035em" }}>
                Warg
              </span>
            </span>
          </Link>

          <nav className="site-nav" aria-label="Main">
            <ul className="site-nav__list" onPointerLeave={floatOut}>
              <li ref={float} className="site-nav__float" aria-hidden data-on="false" />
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
                      {/* The label opens the menu; it is not a page of its own. */}
                      <button
                        type="button"
                        className="site-nav__btn site-nav__btn--menu"
                        onPointerEnter={(e) => floatTo(e.currentTarget, e.pointerType)}
                        aria-expanded={open === item.label}
                        aria-controls={`${baseId}-${item.label}`}
                        // A mouse has already opened it by hovering, so a click keeps it open; a tap toggles it.
                        onClick={(e) => setOpen(open === item.label && (e.nativeEvent as PointerEvent).pointerType !== "mouse" ? null : item.label)}
                        onKeyDown={(e) => onButtonKey(e, item)}
                      >
                        {item.label}
                        <span className="site-nav__caret-btn" aria-hidden>
                          <Caret />
                        </span>
                      </button>
                      <div
                        id={`${baseId}-${item.label}`}
                        className="site-subnav"
                        onKeyDown={(e) => onMenuKey(e, item)}
                      >
                        <div className="site-subnav__card" style={{ ["--rows" as string]: item.rows ?? 8 }}>
                          {item.menu.map((link) => (
                            <Link key={link.label} href={link.href} className="site-nav__link" tabIndex={open === item.label ? 0 : -1}>
                              {link.label}
                              {link.external ? <span className="site-nav__ext">↗</span> : null}
                            </Link>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <Link href={item.href} className="site-nav__btn" onPointerEnter={(e) => floatTo(e.currentTarget, e.pointerType)}>
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="site-header__actions">
            {signedIn ? (
              <Link href="/approvals" className="site-header__signin">
                {header.open}
              </Link>
            ) : (
              <Link href="/sign-up?source=header" className="site-header__signin">
                {header.signUp}
              </Link>
            )}
            <Link href="/contact" className="pill pill--outline">
              {header.contact}
            </Link>
            <Link href="/download" className="pill pill--filled">
              {header.download}
            </Link>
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
                      <Link key={link.label} href={link.href}>
                        {link.label}
                        {link.external ? " ↗" : ""}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <Link key={item.label} href={item.href} className="mobile-sheet__link" style={{ ["--i" as string]: i }}>
                {item.label}
              </Link>
            ),
          )}
        </nav>
        <div className="mobile-sheet__ctas">
          <Link href="/download" className="pill pill--filled">
            {header.download}
          </Link>
          <Link href="/contact" className="pill pill--outline">
            {header.contact}
          </Link>
          <Link href="/sign-in" className="mobile-sheet__signin">
            {header.signIn}
          </Link>
        </div>
      </div>
    </>
  );
}
