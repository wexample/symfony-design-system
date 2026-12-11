import Component from '@wexample/symfony-loader/js/Class/Component';

// An empty state (empty.html.twig): to an agent (`empty.ai.yml`), named by
// the message it was given (EmptyExtension, `agent_said`) — read by the
// component as any other's name.
export default class extends Component {
  // What it shows to be read (find_text): its message.
  public getAgentText(): Record<string, any>[] {
    return this.agentSaid.label ? [{ message: this.agentSaid.label }] : [];
  }
}
