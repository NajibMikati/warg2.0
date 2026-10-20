"use client";

/**
 * When the app runs inside the landing page's hero window, focusing a field or scrolling a row into view must move
 * only the app's own panels, never the page around it. Runs once, before anything in the app focuses or scrolls.
 */
if (typeof window !== "undefined" && window.self !== window.top) {
  const focus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (options?: FocusOptions) {
    focus.call(this, { ...options, preventScroll: true });
  };
  Element.prototype.scrollIntoView = function (arg?: boolean | ScrollIntoViewOptions) {
    let box = this.parentElement;
    while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
    if (!box) return;
    const r = this.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (typeof arg === "object" && arg.block === "center") box.scrollTop += r.top + r.height / 2 - (b.top + b.height / 2);
    else if (r.top < b.top) box.scrollTop -= b.top - r.top;
    else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom;
  };
  document.documentElement.dataset.embedded = "true";
  // Moving between pages inside a window must never add to the visitor's browser history; otherwise Back, a
  // refresh or a return visit can restore the window at the wrong page.
  const replace = history.replaceState.bind(history);
  history.pushState = (data, unused, url) => replace(data, unused, url);
  // A mockup never leaves itself: no new tabs, downloads, external links or popups from inside the window.
  window.open = () => null;
  document.addEventListener(
    "click",
    (e) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      if (a.target === "_blank" || a.hasAttribute("download") || /^(https?:|mailto:|tel:)/.test(href) || /^\/(sign-in|sign-up|share|welcome)/.test(href)) e.preventDefault();
    },
    true,
  );
  // Feature windows on the landing page show the product's screens without the sidebar.
  if (window.name === "warg-compact") document.documentElement.dataset.bare = "true";
}

export function EmbedGuard() {
  return null;
}
