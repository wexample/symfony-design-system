import Component from '@wexample/symfony-loader/js/Class/Component';
import { locationHashParamGet, locationHashParamSet } from '@wexample/js-helpers/Helper/Location';
import { tabsScrollBy, tabsWatch } from '../../js/Helper/TabsHelper';
import type { AgentActionsImplementation } from '@wexample/symfony-loader/js/Interfaces/AgentComponentInterface';
import type { AgentCallContext } from '@wexample/symfony-loader/js/Interfaces/AgentToolInterface';
import { agentTabFind, agentTabName, agentTabOpen, agentTabRead, agentTabNames } from '../../js/Helper/AgentTabsHelper';

export default class extends Component {
  private group: string;
  private hashKey: string;
  private onHashChangeProxy?: EventListener;
  private unwatchFit?: () => void;
  private arrows: HTMLButtonElement[] = [];

  protected async activateListeners(): Promise<void> {
    await super.activateListeners();

    this.group = (this.options?.group as string) || 'default';
    this.hashKey = this.resolveHashKey();

    this.el.querySelectorAll<HTMLElement>('.tabs--item[data-tab]').forEach(el => {
      el.addEventListener('click', this.onTabClick);
    });

    this.onHashChangeProxy = this.onHashChange.bind(this) as EventListener;
    window.addEventListener('hashchange', this.onHashChangeProxy);

    this.fitBar();

    const stored = locationHashParamGet(this.hashKey);
    if (stored) {
      this.activate(stored, true);
    } else {
      const firstTab = this.el.querySelector<HTMLElement>('.tabs--item[data-tab]');
      if (firstTab) {
        this.activate(firstTab.getAttribute('data-tab')!, true);
      }
    }
  }

  protected async deactivateListeners(): Promise<void> {
    this.el.querySelectorAll<HTMLElement>('.tabs--item[data-tab]').forEach(el => {
      el.removeEventListener('click', this.onTabClick);
    });

    if (this.onHashChangeProxy) {
      window.removeEventListener('hashchange', this.onHashChangeProxy);
    }

    this.unwatchFit?.();
    this.arrows.forEach((arrow) => arrow.remove());
    this.arrows = [];

    await super.deactivateListeners();
  }

  // The bar fits the width it is given, as the vue's does (TabsHelper): its
  // words, else its icons, else scrolled between the two arrows put at its
  // ends. A bar of a page's views folds its own way (page-tabs).
  private fitBar(): void {
    const bar = this.el.matches('.tabs') ? this.el : this.el.querySelector<HTMLElement>('.tabs');

    if (!bar || bar.classList.contains('page-tabs')) {
      return;
    }

    const icons = this.app.getServiceOrFail('icon') as { icon(name: string): string };
    const arrow = (side: 'start' | 'end', glyph: string, direction: -1 | 1): HTMLButtonElement => {
      const button = document.createElement('button');

      button.type = 'button';
      button.className = `tabs--arrow tabs--arrow--${side}`;
      button.tabIndex = -1;
      button.setAttribute('aria-hidden', 'true');
      button.innerHTML = icons.icon(glyph);
      button.addEventListener('click', () => tabsScrollBy(bar, direction));

      return button;
    };

    this.arrows = [arrow('start', 'ph:bold/caret-left', -1), arrow('end', 'ph:bold/caret-right', 1)];
    bar.prepend(this.arrows[0]);
    bar.append(this.arrows[1]);
    this.unwatchFit = tabsWatch(bar);
  }

  private resolveHashKey(): string {
    // Auto-scope: tabs inside a modal use 'tab.modal.{group}', inside a panel 'tab.panel.{group}'
    // This prevents conflicts when the same group name is used in both the page and an overlay.
    if (this.el.closest('.modal--content')) {
      return `tab.modal.${this.group}`;
    }
    if (this.el.closest('.panel--content')) {
      return `tab.panel.${this.group}`;
    }
    return `tab.${this.group}`;
  }

  private onTabClick = (event: Event) => {
    event.preventDefault();
    const tab = (event.currentTarget as HTMLElement).getAttribute('data-tab');
    if (tab) this.activate(tab);
  };

  private onHashChange = () => {
    const stored = locationHashParamGet(this.hashKey);
    if (stored) this.activate(stored, true);
  };

  activate(tabName: string, ignoreHistory = false): void {
    locationHashParamSet(this.hashKey, tabName, ignoreHistory);

    this.el.querySelectorAll<HTMLElement>('.tabs--item[data-tab]').forEach(el => {
      el.classList.toggle('tabs--item--active', el.getAttribute('data-tab') === tabName);
    });

    // A bar scrolled sideways — a phone — brings the tab it lit into view.
    this.el.querySelector<HTMLElement>('.tabs--item--active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    const panels = this.el.parentElement?.querySelector<HTMLElement>('.tabs-panels');
    if (panels) {
      panels.querySelectorAll<HTMLElement>('[data-tab]').forEach(panel => {
        panel.hidden = panel.getAttribute('data-tab') !== tabName;
      });
    }
  }

  // What an agent reads and does (`tab.ai.yml`): the tabs as the reader
  // sees them, one opened as the reader presses it — a view shown in place,
  // or a page reached.
  private agentTabs(): HTMLElement[] {
    return [...this.el.querySelectorAll<HTMLElement>('.tabs--item')];
  }

  // Its tabs at a glance as they are drawn, and not from a parameter: the
  // server bar's tabs are tab items the page draws into its body
  // (`slots.body`), which no helper hands it as data (tab.schema.json).
  public getAgentOverview(): Record<string, any> {
    return { tabs: agentTabNames(this.agentTabs().map(agentTabName)) };
  }

  public getAgentLabel(): string | undefined {
    return this.el.getAttribute('aria-label') || undefined;
  }

  public getAgentState(): Record<string, any> {
    const current = this.el.querySelector<HTMLElement>('.tabs--item--active');

    return { current: current ? agentTabName(current) : null };
  }

  public getAgentActions(): AgentActionsImplementation {
    const read = (el: HTMLElement) => agentTabRead(el, el.classList.contains('tabs--item--active'));

    return {
      tabs: () => this.agentTabs().map(read),
      open: ({ tab }) => {
        const el = agentTabFind(this.agentTabs(), tab);

        return agentTabOpen(this.app, el, read(el));
      },
      point: ({ tab }, context?: AgentCallContext) => {
        this.app.services.agentTools?.pointer.point([agentTabFind(this.agentTabs(), tab)], context);

        return { pointed: 1 };
      },
    };
  }
}
