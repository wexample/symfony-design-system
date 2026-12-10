import Component from '@wexample/symfony-loader/js/Class/Component';

// Lines each led by a mark (item-list.html.twig): to an agent
// (`item-list.ai.yml`), each line's words and its tone when it has one, as
// it was given them (ItemListExtension, `agent_said`).
export default class extends Component {
  public getAgentState(): Record<string, any> {
    return { items: this.agentSaid.items ?? [] };
  }
}
