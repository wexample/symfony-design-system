// The page's header and footer put away, the room they took given to what
// the page holds — a board, on demand —, or shown again. Said on the
// document, the layout's frame hiding them (`layout--chrome-hidden`,
// shapes/_layout.scss). Put away, the side menus open fold too, as their own
// toggle folds them (`LAYOUT_MENU_CLOSE_EVENT`): the header that unfolds them
// again is back with them.
export const LAYOUT_CHROME_HIDDEN_CLASS = 'layout--chrome-hidden';

// Heard by every side menu of the layout (menu-collapsible-panel): folded if
// open, kept so as any fold is.
export const LAYOUT_MENU_CLOSE_EVENT = 'layout:menu-close';

export function layoutChromeHide(hidden: boolean): void {
  document.documentElement.classList.toggle(LAYOUT_CHROME_HIDDEN_CLASS, hidden);

  if (hidden) {
    document.dispatchEvent(new CustomEvent(LAYOUT_MENU_CLOSE_EVENT));
  }
}
