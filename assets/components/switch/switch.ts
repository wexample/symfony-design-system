import Component from '@wexample/symfony-loader/js/Class/Component';
import type { AgentActionsImplementation } from '@wexample/symfony-loader/js/Interfaces/AgentComponentInterface';
import { confirmAskFor } from '../../js/Helper/ConfirmHelper';
import { rippleAgentPress } from '../../js/Helper/RippleHelper';
import { agentSwitchOverview, agentSwitchState, agentSwitchWanted, type AgentSwitchValues } from '../../js/Helper/AgentSwitchHelper';

// Flips the switch and says so: `switch:change`, with the new state, bubbles
// from the switch for whatever the page hangs on it. A switch carrying a
// confirmation asks it before switching on, and stays off when refused. One
// the server keeps (`action_on`, `action_off`) posts the address of its new
// state, and the page follows the answer.
//
// An agent turns it the same way a click does, confirmation included.
export default class extends Component {
  protected checked: boolean = false;
  private asking: boolean = false;

  private onToggle = async () => {
    await this.switchTo(!this.checked);
  };

  // Whether the switch ended in that state: false when a confirmation was
  // refused, or another one is already being asked.
  protected async switchTo(next: boolean): Promise<boolean> {
    if (next === this.checked) {
      return true;
    }

    if (this.asking) {
      return false;
    }

    if (next && this.el.dataset.confirmMessage) {
      this.asking = true;

      try {
        if (!(await this.askConfirmation())) {
          return false;
        }
      } finally {
        this.asking = false;
      }
    }

    this.setChecked(next);
    await this.changed(next);
    this.logAgentEvent(`Switched "${this.getAgentLabel() ?? 'switch'}" ${next ? 'on' : 'off'}`, { key: 'switched', detail: { checked: next } });

    return true;
  }

  // What switching does, once switched.
  protected async changed(checked: boolean): Promise<void> {
    this.el.dispatchEvent(new CustomEvent('switch:change', {
      bubbles: true,
      detail: { checked },
    }));

    const action = checked ? this.el.dataset.actionOn : this.el.dataset.actionOff;
    if (action) {
      this.post(action);
    }
  }

  // Posted as a form's button posts: the page goes where the answer leads.
  private post(action: string): void {
    const form = document.createElement('form');
    form.method = 'post';
    form.action = action;
    form.hidden = true;
    document.body.appendChild(form);
    form.submit();
  }

  protected setChecked(checked: boolean): void {
    this.checked = checked;
    this.el.setAttribute('data-checked', String(checked));
    this.el.querySelector('.switch--pill')?.setAttribute('aria-checked', String(checked));
  }

  // A switch that should ask is never turned on without asking.
  private askConfirmation(): Promise<boolean> {
    return confirmAskFor(
      this.app,
      this.el,
      this.trans('WexampleSymfonyDesignSystemBundle.common.system::frontend.switch.cancel')
    );
  }

  // What it stands for when on and when off, when it says (`on_value`,
  // `off_value`).
  protected get agentValues(): AgentSwitchValues {
    return { on: this.el.dataset.onValue || null, off: this.el.dataset.offValue || null };
  }

  // What the actions of `switch.ai.yml` do: the same as a click.
  public getAgentActions(): AgentActionsImplementation {
    const outcome = (switched: boolean) => ({ ...agentSwitchState(this.checked, this.agentValues), switched });
    // Pressed where the reader sees it, then switched.
    const press = () => rippleAgentPress(this.app, this.el.querySelector<HTMLElement>('.switch--pill'));

    return {
      get: () => agentSwitchState(this.checked, this.agentValues),
      set: async (asked) => {
        const wanted = agentSwitchWanted(asked, this.agentValues);
        await press();

        return outcome(await this.switchTo(wanted));
      },
      toggle: async () => {
        await press();
        return outcome(await this.switchTo(!this.checked));
      },
    };
  }

  public getAgentState(): Record<string, any> {
    return agentSwitchState(this.checked, this.agentValues);
  }

  public getAgentOverview(): Record<string, any> | undefined {
    return agentSwitchOverview(this.agentValues);
  }

  protected async activateListeners(): Promise<void> {
    this.checked = this.el.dataset.checked === 'true';
    this.el.addEventListener('click', this.onToggle);
  }

  protected async deactivateListeners(): Promise<void> {
    this.el.removeEventListener('click', this.onToggle);
  }
}
