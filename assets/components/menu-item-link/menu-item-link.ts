import AgentNavigation from '@wexample/symfony-loader/js/Class/AgentNavigation';
import Component from '@wexample/symfony-loader/js/Class/Component';
import type { AgentActionsImplementation } from '@wexample/symfony-loader/js/Interfaces/AgentComponentInterface';
import { rippleAgentPress, rippleOnPress } from '../../js/Helper/RippleHelper';

// An entry of a menu. It does nothing a link does not already do but answer
// a press with a wave; the rest is for an agent, which reads it, follows it,
// or points it out (`menu-item-link.ai.yml`).
export default class extends Component {
  private stopRipple: () => void = () => {};

  protected async activateListeners(): Promise<void> {
    await super.activateListeners();
    this.stopRipple = rippleOnPress(this.linkEl);
    this.yieldToNarrower();
  }

  // Lit for the section the page stands in (menu-item-link.html.twig), it
  // gives way to an entry of the same menu leading closer to the page —
  // /strategies to /strategies/indicators —: one entry is the page read, the
  // one saying it most precisely. Its own words cannot know its neighbours,
  // so the menu settles it once drawn.
  private yieldToNarrower(): void {
    const link = this.linkEl;
    const menu = link?.closest('nav, .menu, ul:not(ul ul)');
    const href = link?.getAttribute('href');

    if (!link || !menu || !href || !link.classList.contains('active')) {
      return;
    }

    const narrower = [...menu.querySelectorAll<HTMLAnchorElement>('a.active[href]')].some((other) => {
      const otherHref = other.getAttribute('href') ?? '';

      return other !== link && otherHref.length > href.length && otherHref.startsWith(href.endsWith('/') ? href : `${href}/`);
    });

    if (narrower) {
      link.classList.remove('active');
    }
  }

  protected async deactivateListeners(): Promise<void> {
    this.stopRipple();
    await super.deactivateListeners();
  }

  private get linkEl(): HTMLAnchorElement | null {
    return this.el.querySelector('a[href]');
  }

  public getAgentState(): Record<string, any> {
    return {
      href: this.linkEl?.getAttribute('href') ?? null,
      current: this.linkEl?.classList.contains('active') ?? false,
    };
  }

  public getAgentActions(): AgentActionsImplementation {
    return {
      // Pressed where the reader sees it, then followed.
      go: async () => {
        await rippleAgentPress(this.app, this.linkEl);

        return new AgentNavigation(this.linkEl.href, { opened: this.getAgentLabel() });
      },
    };
  }

  // The frame goes round the link, the part of the entry the reader sees.
  public getAgentFrameElement(): HTMLElement | null {
    return this.linkEl;
  }
}
