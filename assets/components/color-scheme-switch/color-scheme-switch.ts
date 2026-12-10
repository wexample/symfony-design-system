import AssetUsage from '@wexample/symfony-loader/js/Class/AssetUsage';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';
import type { AgentActionsImplementation } from '@wexample/symfony-loader/js/Interfaces/AgentComponentInterface';
import Switch from '../switch/switch';

// A switch whose two states are the colour schemes, light when on: switching
// sets the layout's scheme and keeps the choice beyond the page.
export default class extends Switch {
  protected async changed(checked: boolean): Promise<void> {
    const scheme = checked ? 'light' : 'dark';

    await (this.app.layout as any).setUsage(AssetUsage.USAGE_COLOR_SCHEME, scheme, true);
    this.app.persistUiState('ui.color_scheme', scheme);
  }

  // To an agent, the scheme asked by its name — `dark` — rather than as the
  // switch's on or off, which a reader of "Light mode" has to turn around.
  public getAgentActions(): AgentActionsImplementation {
    const actions = super.getAgentActions();

    return {
      ...actions,
      // Not offered: `set` and `toggle` say on and off, which an agent asked
      // for dark colours read as on — the scheme is said by its name only.
      set: null,
      toggle: null,
      set_scheme: async ({ scheme }) => {
        if (scheme !== 'light' && scheme !== 'dark') {
          throw new AgentToolError('unknown_scheme', { scheme, schemes: ['light', 'dark'] });
        }

        await actions.set!({ checked: scheme === 'light' });

        return { scheme: this.checked ? 'light' : 'dark' };
      },
    };
  }

  // The scheme the page shows, whatever the markup was drawn with.
  protected async activateListeners(): Promise<void> {
    await super.activateListeners();
    this.setChecked(!document.body.classList.contains('usage-color-scheme-dark'));
  }
}
