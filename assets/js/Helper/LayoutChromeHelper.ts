// The page's header and footer put away, the room they took given to what
// the page holds — a board, on demand —, or shown again. Said on the
// document, the layout's frame hiding them (`layout--chrome-hidden`,
// shapes/_layout.scss).
export const LAYOUT_CHROME_HIDDEN_CLASS = 'layout--chrome-hidden';

export function layoutChromeHide(hidden: boolean): void {
  document.documentElement.classList.toggle(LAYOUT_CHROME_HIDDEN_CLASS, hidden);
}
