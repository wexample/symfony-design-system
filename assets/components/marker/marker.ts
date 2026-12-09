import Component from '@wexample/symfony-loader/js/Class/Component';
import { domReadText } from '@wexample/js-helpers/Helper/Dom';

// A marker (marker.html.twig): to an agent (`marker.ai.yml`), named by its
// words — or, a glyph alone, by the name it carries —, its tone, and how
// many when it counts.
export default class extends Component {
  public getAgentLabel(): string | undefined {
    return domReadText(this.el.querySelector('.marker--label'))
      || this.el.getAttribute('aria-label')
      || undefined;
  }

  public getAgentState(): Record<string, any> {
    const count = domReadText(this.el.querySelector('.marker--count'));

    return {
      // The first of its modifiers, as the template writes it.
      tone: Array.from(this.el.classList).find((name) => name.startsWith('marker--'))?.slice('marker--'.length) ?? null,
      ...(count ? { count } : {}),
    };
  }
}
