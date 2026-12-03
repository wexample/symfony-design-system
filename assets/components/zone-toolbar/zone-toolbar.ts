import Component from '@wexample/symfony-loader/js/Class/Component';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';
import type { AgentActionsImplementation, AgentComponentProviderInterface } from '@wexample/symfony-loader/js/Interfaces/AgentComponentInterface';

// A bar of tools on end (`zone--toolbar`), as an IDE has one: each icon opens
// or closes a zone of the row — `data-zone-toggle`, the zone's id —, and of the
// icons of one group (`zone--toolbar-group`) one only is open at a time: opening
// one closes the other. Pressing the open one closes it. An icon naming a
// `data-ui-state` key has its state kept there, the page drawing it as it was
// left; the page draws the first state itself (`aria-pressed`, `zone--closed`).
// A control of the bar a zone owns (`data-zone-control-for`) is shown with it.
//
// To an agent (`zone-toolbar.ai.yml`), the bar is its dock: its zones are its
// tools, read, opened and closed through their icons, as the user does; what
// a closed one holds is not shown. They stand beside the bar, not in it: it
// holds them (`getAgentHeldElements`).
export default class extends Component {
  protected async activateListeners(): Promise<void> {
    await super.activateListeners();

    this.el.addEventListener('click', this.onClick);
  }

  protected async deactivateListeners(): Promise<void> {
    this.el.removeEventListener('click', this.onClick);

    await super.deactivateListeners();
  }

  private onClick = (event: MouseEvent): void => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-zone-toggle]');

    if (!button || !this.el.contains(button)) {
      return;
    }

    event.preventDefault();

    const open = button.getAttribute('aria-pressed') !== 'true';
    const states: Record<string, boolean> = {};

    if (open) {
      const group = button.closest('.zone--toolbar-group') ?? this.el;

      group.querySelectorAll<HTMLElement>('[data-zone-toggle][aria-pressed="true"]').forEach((other) => {
        if (other !== button) {
          this.toggle(other, false, states);
        }
      });
    }

    this.toggle(button, open, states);

    if (Object.keys(states).length) {
      this.app.persistUiStates(states);
    }
  };

  private toggle(button: HTMLElement, open: boolean, states: Record<string, boolean>): void {
    button.setAttribute('aria-pressed', String(open));
    document.getElementById(button.dataset.zoneToggle ?? '')?.classList.toggle('zone--closed', !open);

    // The controls of the bar the zone owns come and go with it.
    this.el.querySelectorAll<HTMLElement>(`[data-zone-control-for="${button.dataset.zoneToggle}"]`).forEach((control) => {
      control.hidden = !open;
    });

    if (button.dataset.uiState) {
      states[button.dataset.uiState] = open;
    }
  }

  // The zones it opens, each a tool, as its icons name them.
  private zones(): HTMLElement[] {
    return Array.from(this.el.querySelectorAll<HTMLElement>('[data-zone-toggle]'))
      .map((toggle) => document.getElementById(toggle.dataset.zoneToggle ?? ''))
      .filter((zone): zone is HTMLElement => Boolean(zone));
  }

  private toggleOf(zone: HTMLElement): HTMLElement | null {
    return document.querySelector<HTMLElement>(`[data-zone-toggle="${CSS.escape(zone.id)}"]`);
  }

  private labelOf(zone: HTMLElement): string {
    return this.toggleOf(zone)?.getAttribute('aria-label')
      ?? zone.querySelector('.tool-dock--head-label')?.textContent?.trim()
      ?? zone.id;
  }

  private isZoneOpen(zone: HTMLElement): boolean {
    return !zone.classList.contains('zone--closed');
  }

  private zoneNamed(tool: string): HTMLElement {
    const wanted = String(tool ?? '').trim().toLowerCase();
    const zones = this.zones();
    const zone = zones.find((candidate) => this.labelOf(candidate).toLowerCase() === wanted || candidate.id.toLowerCase() === wanted);

    if (!zone) {
      throw new AgentToolError('unknown_tool', { tool, tools: zones.map((candidate) => this.labelOf(candidate)) });
    }

    return zone;
  }

  // Pressed as its icon is, when the zone is not already as asked.
  private async setZoneOpen(zone: HTMLElement, open: boolean): Promise<void> {
    if (this.isZoneOpen(zone) !== open) {
      this.toggleOf(zone)?.click();
    }
  }

  public getAgentState(): Record<string, any> {
    return { open: this.zones().filter((zone) => this.isZoneOpen(zone)).map((zone) => this.labelOf(zone)) };
  }

  public getAgentActions(): AgentActionsImplementation {
    return {
      tools: () => ({
        tools: this.zones().map((zone) => ({ tool: this.labelOf(zone), ...(this.isZoneOpen(zone) ? { open: true } : {}) })),
      }),
      open: async ({ tool }) => {
        const zone = this.zoneNamed(tool);
        await this.setZoneOpen(zone, true);

        return { opened: this.labelOf(zone) };
      },
      close: async ({ tool }) => {
        const zone = this.zoneNamed(tool);
        await this.setZoneOpen(zone, false);

        return { closed: this.labelOf(zone) };
      },
    };
  }

  // The hand goes to the tool's icon, where the user presses it.
  public getAgentActionElement(action: string, args?: Record<string, any>): HTMLElement | null {
    if (!args?.tool) {
      return null;
    }

    try {
      return this.toggleOf(this.zoneNamed(args.tool));
    } catch {
      return null;
    }
  }

  // Its zones, beside its bar: what stands in them is the dock's.
  public getAgentHeldElements(): HTMLElement[] {
    return this.zones();
  }

  private zoneOf(child: AgentComponentProviderInterface): HTMLElement | null {
    return this.zones().find((zone) => child.el && zone.contains(child.el)) ?? null;
  }

  // What stands in a closed zone is not shown.
  public isAgentChildShown(child: AgentComponentProviderInterface): boolean {
    const zone = this.zoneOf(child);

    return !zone || this.isZoneOpen(zone);
  }

  // Pointed at in a closed zone: the zone opened first.
  public async revealAgentChild(child: AgentComponentProviderInterface): Promise<void> {
    const zone = this.zoneOf(child);

    if (zone) {
      await this.setZoneOpen(zone, true);
    }
  }
}
