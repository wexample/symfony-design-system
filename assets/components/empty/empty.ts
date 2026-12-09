import Component from '@wexample/symfony-loader/js/Class/Component';

// An empty state (empty.html.twig): to an agent (`empty.ai.yml`), named by
// the message it was given (EmptyExtension).
export default class extends Component {
  public getAgentLabel(): string | undefined {
    return this.options.message || undefined;
  }
}
