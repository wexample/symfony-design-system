import Component from '@wexample/symfony-loader/js/Class/Component';
import { domReadText } from '@wexample/js-helpers/Helper/Dom';

const TONE_PREFIX = 'item-list--item--';

// Lines each led by a mark (item-list.html.twig): to an agent
// (`item-list.ai.yml`), each line's words and its tone when it has one.
export default class extends Component {
  public getAgentState(): Record<string, any> {
    return {
      items: Array.from(this.el.querySelectorAll<HTMLElement>(':scope > .item-list--item')).map((item) => {
        const tone = Array.from(item.classList).find((name) => name.startsWith(TONE_PREFIX))?.slice(TONE_PREFIX.length);

        return {
          label: domReadText(item.querySelector('.item-list--label')),
          ...(tone ? { tone } : {}),
        };
      }),
    };
  }
}
