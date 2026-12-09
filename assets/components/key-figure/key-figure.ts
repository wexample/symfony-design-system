import Component from '@wexample/symfony-loader/js/Class/Component';

// A key figure (key-figure.html.twig): to an agent (`key-figure.ai.yml`),
// named by its label, and what the card says as it was given it
// (KeyFigureExtension).
export default class extends Component {
  public getAgentLabel(): string | undefined {
    return this.options.figure?.label || undefined;
  }

  public getAgentState(): Record<string, any> {
    return this.options.figure ?? {};
  }
}
