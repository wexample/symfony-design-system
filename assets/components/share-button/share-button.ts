import Component from '@wexample/symfony-loader/js/Class/Component';
import { clipboardCopy } from '../../js/Helper/ClipboardHelper';

// How long the check — or the cross — stays once the address was copied.
const SHARE_BUTTON_FEEDBACK = 2000;

export default class extends Component {
  private timer?: number;

  protected async activateListeners(): Promise<void> {
    await super.activateListeners();

    this.el.addEventListener('click', this.onClick);
  }

  protected async deactivateListeners(): Promise<void> {
    this.el.removeEventListener('click', this.onClick);
    window.clearTimeout(this.timer);

    await super.deactivateListeners();
  }

  // The system's sheet where the browser has one; else the address copied.
  private onClick = async (): Promise<void> => {
    const button = this.el as HTMLButtonElement;
    const url = button.dataset.shareUrl || window.location.href;
    const data: ShareData = { url, title: button.dataset.shareTitle || document.title };

    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data);
      } catch {
        // Closed without sharing, or refused: nothing to say.
      }

      return;
    }

    this.copied(await clipboardCopy(url));
  };

  private copied(copied: boolean): void {
    const button = this.el as HTMLButtonElement;
    const title = button.getAttribute('aria-label') ?? '';
    const said = (copied ? button.dataset.shareCopied : button.dataset.shareFailed) ?? '';

    button.classList.toggle('is-copied', copied);
    button.classList.toggle('is-failed', !copied);
    button.title = said;
    button.querySelector('.share-button--status')!.textContent = said;

    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      button.classList.remove('is-copied', 'is-failed');
      button.title = title;
      button.querySelector('.share-button--status')!.textContent = '';
    }, SHARE_BUTTON_FEEDBACK);
  }
}
