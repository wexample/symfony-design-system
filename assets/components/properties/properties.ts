import Component from '@wexample/symfony-loader/js/Class/Component';

// A list of keys and values (properties.html.twig): to an agent
// (`properties.ai.yml`), named by its keys — what it tells, read in the
// page's frame — and the rows it was given (PropertiesExtension).
export default class extends Component {
  public getAgentLabel(): string | undefined {
    return (this.options.rows ?? []).map((row: { key: string }) => row.key).join(', ') || undefined;
  }

  public getAgentState(): Record<string, any> {
    return { rows: this.options.rows ?? [] };
  }
}
