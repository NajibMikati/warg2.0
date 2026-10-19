/** Shared keyboard rules, so every page's shortcuts agree. */

/** True while focus is in a field, where single-letter shortcuts must not fire. */
export function isTyping(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  return !!t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));
}

/** True while a dialog, sheet, or menu is open. The tour card does not count: it lets you try the shortcut it teaches. */
export function overlayOpen() {
  return !!document.querySelector(
    '[role="dialog"]:not([data-tour-card]), [role="alertdialog"], [role="menu"], [role="listbox"]:not([data-queue])',
  );
}
