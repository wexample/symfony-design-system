import AgentNavigation from '@wexample/symfony-loader/js/Class/AgentNavigation';
import Component from '@wexample/symfony-loader/js/Class/Component';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';
import type { AgentActionsImplementation } from '@wexample/symfony-loader/js/Interfaces/AgentComponentInterface';
import { domReadText } from '@wexample/js-helpers/Helper/Dom';
import { agentNamed } from '../../js/Helper/AgentNamedHelper';
import { rippleAgentPress } from '../../js/Helper/RippleHelper';

// The trail of pages above the one read (breadcrumb.html.twig): to an agent
// (`breadcrumb.ai.yml`), the pages by their names, the one read marked, each
// above it reached as a click on it does. Named by its pages, as tabs are
// by their tabs — « Home › Projects › Members », `back` for the way back
// alone —, as the helper gave them (BreadcrumbExtension, `agent_said`): the
// page `go` takes is read in the page's outline, never guessed. The element
// it is mounted on is the one its template ends on: the trail — a way back
// drawn with nothing above it draws nothing, and the component then shows
// nothing.
export default class extends Component {
  private get isTrail(): boolean {
    return this.el?.classList?.contains('breadcrumb') ?? false;
  }

  public getAgentExposure(): boolean | string[] | undefined {
    return this.isTrail ? super.getAgentExposure() : false;
  }

  private items(): { name: string; href: string | null; current: boolean }[] {
    return Array.from(this.el.querySelectorAll<HTMLElement>('.breadcrumb--item')).map((item) => ({
      name: domReadText(item.querySelector('.breadcrumb--label')),
      href: item instanceof HTMLAnchorElement ? item.getAttribute('href') : null,
      current: item.classList.contains('breadcrumb--item--current'),
    }));
  }

  public getAgentState(): Record<string, any> {
    return { pages: this.items().map((item) => item.name) };
  }

  public getAgentActions(): AgentActionsImplementation {
    return {
      pages: () => ({
        pages: this.items().map((item) => ({ page: item.name, ...(item.href ? { href: item.href } : {}), ...(item.current ? { current: true } : {}) })),
      }),
      // Where it goes (`to`): a page of the trail by its name.
      go: async ({ to }) => {
        const found = agentNamed(this.items(), to, 'page', (item) => item.name);

        if (!found.href) {
          throw new AgentToolError('current_page', { page: found.name });
        }

        const link = this.el.querySelector<HTMLAnchorElement>(`a.breadcrumb--item[href="${CSS.escape(found.href)}"]`);
        await rippleAgentPress(this.app, link);

        return new AgentNavigation(link?.href ?? found.href, { opened: found.name });
      },
    };
  }
}
