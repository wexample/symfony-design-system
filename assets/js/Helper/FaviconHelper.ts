/**
 * Makes a drawing of the page the icon of its tab, in the colour it wears
 * there: a file linked as an icon reads none of the page's styles, so what it
 * paints in `currentColor` would come out black.
 */
export function faviconFromDrawing(drawing: SVGSVGElement): void {
  const icon = drawing.cloneNode(true) as SVGSVGElement;

  icon.removeAttribute('class');
  icon.setAttribute('color', window.getComputedStyle(drawing).color);

  const links = document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]');
  const link = links[0] ?? document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'icon' }));

  link.type = 'image/svg+xml';
  link.href = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(icon))}`;
}
