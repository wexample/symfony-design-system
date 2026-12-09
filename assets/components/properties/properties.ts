import Component from '@wexample/symfony-loader/js/Class/Component';

// A list of keys and values (properties.html.twig): to an agent
// (`properties.ai.yml`), the rows it was given (PropertiesExtension).
export default class extends Component {
  public getAgentState(): Record<string, any> {
    return { rows: this.options.rows ?? [] };
  }
}
