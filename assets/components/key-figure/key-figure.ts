import Component from '@wexample/symfony-loader/js/Class/Component';
import { domReadText } from '@wexample/js-helpers/Helper/Dom';

// A key figure (key-figure.html.twig): to an agent (`key-figure.ai.yml`),
// named by its label, its value with its unit, and how it moved or what it
// is measured against when the card says so.
export default class extends Component {
  private read(selector: string): string | undefined {
    return domReadText(this.el.querySelector(selector)) || undefined;
  }

  public getAgentLabel(): string | undefined {
    return this.read('.block--figure-label');
  }

  public getAgentState(): Record<string, any> {
    const trend = this.read('.block--figure-trend');
    const sub = this.read('.block--figure-sub');

    return {
      label: this.getAgentLabel() ?? null,
      value: this.read('.block--figure-value') ?? null,
      ...(trend ? { trend } : {}),
      ...(sub ? { sub } : {}),
    };
  }
}
