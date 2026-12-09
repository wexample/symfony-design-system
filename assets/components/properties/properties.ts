import Component from '@wexample/symfony-loader/js/Class/Component';
import { domReadText } from '@wexample/js-helpers/Helper/Dom';

// A list of keys and values (properties.html.twig): to an agent
// (`properties.ai.yml`), its rows as the reader reads them — an identifier
// whole rather than the end it shows, an empty value null.
export default class extends Component {
  public getAgentState(): Record<string, any> {
    return {
      rows: Array.from(this.el.querySelectorAll<HTMLElement>(':scope > .properties--row')).map((row) => {
        const value = row.querySelector<HTMLElement>('.properties--value');
        const identifier = value?.querySelector<HTMLElement>('.identifier--value');

        return {
          key: domReadText(row.querySelector('.properties--key')),
          value: !value || value.classList.contains('properties--value--empty')
            ? null
            : identifier ? identifier.dataset.tooltip ?? domReadText(identifier) : domReadText(value),
        };
      }),
    };
  }
}
