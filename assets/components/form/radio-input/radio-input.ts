import Field from '../../../js/Class/Field';
import type { AssistanceWriteOptions } from '@wexample/js-api/Helper/Assistance';
import type { AgentActionsImplementation } from '@wexample/symfony-loader/js/Interfaces/AgentComponentInterface';
import {
  agentFieldChoiceFind,
  agentFieldChoicesAnswer,
  agentFieldChoicesSearch,
  agentFieldQueries,
  agentFieldSelectState,
  type AgentFieldChoice,
} from '../../../js/Helper/AgentFieldHelper';

export default class extends Field {
  /**
   * A set of radios has no single control standing for the field: the value
   * names which one of them is taken, so the group is searched rather than the
   * first one written into.
   */
  protected async writeValueAssisted(
    value: unknown,
    options: AssistanceWriteOptions
  ): Promise<void> {
    const target = String(value ?? '');
    const option = this.el.querySelector<HTMLInputElement>(
      `input[type="radio"][value="${CSS.escape(target)}"]`
    );

    if (!option) {
      return;
    }

    option.checked = true;
    this.notifyChanged(option);
  }

  // The radio taken: its value, none when none is.
  get fieldValue(): unknown {
    return this.el.querySelector<HTMLInputElement>('input[type="radio"]:checked')?.value ?? '';
  }

  // Its choices, a radio each, by value and by the label beside it.
  private agentChoices(): AgentFieldChoice[] {
    return Array.from(this.el.querySelectorAll<HTMLInputElement>('input[type="radio"]')).map((radio) => ({
      value: radio.value,
      label: this.el.querySelector(`label[for="${CSS.escape(radio.id)}"]`)?.textContent?.trim() || radio.value,
    }));
  }

  // What an agent reads and does (`radio-input.ai.yml`): a select's, the
  // choices all shown (AgentFieldHelper).
  public getAgentState(): Record<string, any> {
    return agentFieldSelectState(this.agentFieldFacts(), this.agentChoices());
  }

  public getAgentActions(): AgentActionsImplementation {
    const choose = async ({ value, option }: Record<string, any>) => {
      const choice = agentFieldChoiceFind(this.agentChoices(), option ?? value);

      await this.setValueAssisted(choice.value);

      return { ...this.agentValueState(), label: choice.label };
    };

    return {
      ...super.getAgentActions(),
      get: () => {
        const value = String(this.fieldValue);

        return { value, label: this.agentChoices().find((choice) => choice.value === value)?.label ?? '' };
      },
      choices: async (args) => agentFieldChoicesAnswer(await agentFieldChoicesSearch({ own: this.agentChoices() }, agentFieldQueries(args))),
      set: choose,
      choose,
    };
  }
}
