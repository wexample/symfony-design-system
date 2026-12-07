// The page's icon with a red dot at its corner, while something waits for
// whoever is not looking at the page — a message, an answer: seen from
// another tab, in the tab bar. Two reasons for it:
// - `show()`, something happened while the page was out of sight (another
//   tab, another window): the dot goes by itself as soon as the page is
//   looked at again, or at once with `clear()`;
// - `setWaiting(true)`, something waits to be read — lines unread: the dot
//   stays, looked at or not, until `setWaiting(false)`.
// Drawn while either holds.
//
// Drawn from the page's own icon (`<link rel="icon">`, else /favicon.ico),
// whatever it is; an icon that cannot be read — another origin — leaves the
// dot alone on a blank ground.
export default class FaviconBadge {
  private static readonly SIZE: number = 64;

  private static readonly COLOR: string = '#e5484d';

  // The icon as the page gave it, put back once read; null while none is drawn.
  private static original: { link: HTMLLinkElement; href: string | null; created: boolean } | null = null;

  private static listening: boolean = false;

  // Something happened out of sight, until the page is looked at.
  private static happened: boolean = false;

  // Something waits to be read, until said otherwise.
  private static waiting: boolean = false;

  // Whether the page is looked at: its tab shown, its window focused.
  public static isLookedAt(): boolean {
    return !document.hidden && document.hasFocus();
  }

  public static async show(): Promise<void> {
    if (FaviconBadge.isLookedAt()) {
      return;
    }

    FaviconBadge.listen();
    FaviconBadge.happened = true;
    await FaviconBadge.render();
  }

  public static clear(): void {
    FaviconBadge.happened = false;
    void FaviconBadge.render();
  }

  public static async setWaiting(waiting: boolean): Promise<void> {
    FaviconBadge.waiting = waiting;
    await FaviconBadge.render();
  }

  // The dot drawn while a reason holds, the page's icon put back otherwise.
  private static async render(): Promise<void> {
    if (FaviconBadge.happened || FaviconBadge.waiting) {
      if (FaviconBadge.original) {
        return;
      }

      const existing = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
      const link = existing ?? Object.assign(document.createElement('link'), { rel: 'icon' });
      const source = existing?.href || `${window.location.origin}/favicon.ico`;

      FaviconBadge.original = { link, href: existing?.getAttribute('href') ?? null, created: !existing };
      if (!existing) {
        document.head.appendChild(link);
      }

      link.href = await FaviconBadge.draw(source);

      return;
    }

    const original = FaviconBadge.original;

    if (!original) {
      return;
    }

    FaviconBadge.original = null;

    if (original.created) {
      original.link.remove();
    } else if (original.href !== null) {
      original.link.setAttribute('href', original.href);
    }
  }

  // Looked at again — the tab shown, the window focused —: what happened is seen.
  private static listen(): void {
    if (FaviconBadge.listening) {
      return;
    }

    FaviconBadge.listening = true;
    const clearIfLookedAt = () => {
      if (FaviconBadge.isLookedAt()) {
        FaviconBadge.clear();
      }
    };
    window.addEventListener('focus', clearIfLookedAt);
    document.addEventListener('visibilitychange', clearIfLookedAt);
  }

  private static async draw(source: string): Promise<string> {
    const size = FaviconBadge.SIZE;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d') as CanvasRenderingContext2D;

    try {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.src = source;
      await image.decode();
      context.drawImage(image, 0, 0, size, size);
    } catch {
      // Unreadable: the dot alone.
    }

    const radius = size * 0.22;
    context.beginPath();
    context.arc(size - radius - 2, radius + 2, radius, 0, 2 * Math.PI);
    context.fillStyle = FaviconBadge.COLOR;
    context.fill();
    context.lineWidth = 4;
    context.strokeStyle = '#ffffff';
    context.stroke();

    return canvas.toDataURL('image/png');
  }
}
