import AgentNavigation from '@wexample/symfony-loader/js/Class/AgentNavigation';
import Component from '@wexample/symfony-loader/js/Class/Component';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';
import type { AgentActionsImplementation } from '@wexample/symfony-loader/js/Interfaces/AgentComponentInterface';
import { domReadText } from '@wexample/js-helpers/Helper/Dom';
import { agentNamed } from '../../js/Helper/AgentNamedHelper';
import { agentPartAction, agentPartText } from '@wexample/symfony-loader/js/Helper/AgentPartHelper';
import { rippleAgentPress } from '../../js/Helper/RippleHelper';

type ListDetailRow = { el: HTMLElement; title: string; subtitle: string; end: string; href: string | null; current: boolean };

// A list read one at a time (list-detail.html.twig): to an agent
// (`list-detail.ai.yml`, a list as bar-list's), the rows it draws itself,
// by their titles, the one read marked; one opened as its link opens it,
// the page leaving for it. Rows a vue draws in it are that vue's: the
// component then shows nothing of its own.
export default class extends Component {
  private get rowsEl(): HTMLElement | null {
    return this.el?.querySelector<HTMLElement>('[data-list-detail-rows]') ?? null;
  }

  public getAgentExposure(): boolean | string[] | undefined {
    return this.rowsEl || this.el?.querySelector(':scope .zone--content > .empty') ? super.getAgentExposure() : false;
  }

  private rows(): ListDetailRow[] {
    return Array.from(this.rowsEl?.querySelectorAll<HTMLElement>(':scope > .bar') ?? []).map((el) => ({
      el,
      title: domReadText(el.querySelector('.bar--title-block > :first-child')),
      subtitle: domReadText(el.querySelector('.bar--subtitle')),
      // What its end says — a result, a count —, read as words.
      end: domReadText(el.querySelector('.bar--trailing')),
      href: el instanceof HTMLAnchorElement ? el.getAttribute('href') : null,
      current: el.getAttribute('aria-current') === 'true',
    }));
  }

  public getAgentState(): Record<string, any> {
    const rows = this.rows();
    const current = rows.find((row) => row.current);

    return { items: rows.map((row) => row.title), ...(current ? { selected: current.title } : {}) };
  }

  // What it shows to be read (find_text): its rows, as `items` gives them,
  // each acted on by its own id (`list/item:<title>`).
  public getAgentText(): Record<string, any>[] {
    return this.rows().map((row) => agentPartText('item', row.title, {
      item: row.title,
      ...(row.subtitle ? { subtitle: row.subtitle } : {}),
      ...(row.end ? { end: row.end } : {}),
      ...(row.current ? { selected: true } : {}),
    }, row.href ? ['open'] : []));
  }

  // A row acted on by its own id: opened, as its link opens it.
  public getAgentPartAction(part: string, action: string): { action: string; arguments: Record<string, any> } | null {
    return agentPartAction(part, action, 'item', ['open']);
  }

  // Where a row stands, for `point`.
  public getAgentPartElement(part: string): HTMLElement | null {
    return this.rows().find((row) => `item:${row.title}` === part)?.el ?? null;
  }

  public getAgentActions(): AgentActionsImplementation {
    return {
      items: () => ({
        items: this.rows().map((row) => ({
          item: row.title,
          ...(row.subtitle ? { subtitle: row.subtitle } : {}),
          ...(row.end ? { end: row.end } : {}),
          ...(row.current ? { selected: true } : {}),
        })),
      }),
      open: async ({ item }) => {
        const row = agentNamed(this.rows(), item, 'item', (candidate) => candidate.title);

        if (!row.href) {
          throw new AgentToolError('not_openable', { item: row.title });
        }

        await rippleAgentPress(this.app, row.el);

        return new AgentNavigation((row.el as HTMLAnchorElement).href, { opened: row.title });
      },
      select: null,
      remove: null,
    };
  }
}
