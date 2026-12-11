import Component from '@wexample/symfony-loader/js/Class/Component';

// A list of keys and values (properties.html.twig): to an agent
// (`properties.ai.yml`), named by its keys — what it tells, read in the
// page's frame — and the rows it was given (PropertiesExtension, `agent_said`).
export default class extends Component {
  public getAgentState(): Record<string, any> {
    return { rows: this.agentSaid.rows ?? [] };
  }

  // What it shows to be read (find_text): a key and its value a passage.
  public getAgentText(): Record<string, any>[] {
    return this.agentSaid.rows ?? [];
  }
}
