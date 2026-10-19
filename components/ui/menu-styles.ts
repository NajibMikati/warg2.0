// Shared look for every floating surface: menus, selects, popovers, comboboxes.
export const floatingSurface =
  "z-50 rounded-card border border-border bg-panel p-1 text-body text-ink shadow-menu motion-pop";

export const menuItem = [
  "relative flex h-8.5 w-full cursor-default select-none items-center gap-2 rounded-control px-2 text-body text-ink outline-none",
  "data-[highlighted]:bg-selected data-[state=open]:bg-selected",
  "data-[disabled]:text-ink-tertiary data-[disabled]:pointer-events-none",
  "[&_svg]:size-4 [&_svg]:shrink-0 [&>svg:first-child]:text-ink-secondary",
].join(" ");

export const menuLabel = "px-2 pb-1 pt-2 text-label text-ink-secondary";
export const menuSeparator = "-mx-1 my-1 h-px bg-border";
