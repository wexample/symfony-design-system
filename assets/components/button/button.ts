import AgentNavigation from '@wexample/symfony-loader/js/Class/AgentNavigation';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';
import Component from '@wexample/symfony-loader/js/Class/Component';
import type { AgentActionsImplementation } from '@wexample/symfony-loader/js/Interfaces/AgentComponentInterface';
import { buttonSetLoading } from '../../js/Helper/ButtonHelper';
import { clipboardCopy } from '../../js/Helper/ClipboardHelper';
import { confirmAskFor } from '../../js/Helper/ConfirmHelper';
import { rippleAgentPress, rippleOnPress } from '../../js/Helper/RippleHelper';

// A button carrying a confirmation (`confirm`) asks it before anything
// happens, whoever presses it — the reader, or an agent (`button.ai.yml`).
// One sending a form leaves the asking to the form's own (ConfirmService),
// which reads the same attributes: asked here as well, the reader would
// answer twice.
// How long the check — or the cross — stays once its action is done.
const BUTTON_ACTION_FEEDBACK = 2000;

export default class extends Component {
  private stopRipple: () => void = () => {};

  private actionTimer?: number;

  // Set for the length of a press already confirmed, which the click
  // listener lets through.
  private confirmed: boolean = false;

  async activateListeners(): Promise<void> {
    await super.activateListeners();
    this.stopRipple = rippleOnPress(this.el);
    this.el.addEventListener('click', this.onClick, true);

    // What it does by itself (`action`): on the click that went through — a
    // confirmation asked first holds it back until accepted.
    if (this.el.dataset.buttonAction) {
      this.el.addEventListener('click', this.onAction);
    }

    const button = this.el as HTMLButtonElement;
    if (button.type === 'submit' && button.form) {
      button.form.addEventListener('submit', this.onSubmit);
    }
  }

  async deactivateListeners(): Promise<void> {
    (this.el as HTMLButtonElement).form?.removeEventListener('submit', this.onSubmit);
    this.el.removeEventListener('click', this.onClick, true);
    this.el.removeEventListener('click', this.onAction);
    window.clearTimeout(this.actionTimer);
    this.stopRipple();

    await super.deactivateListeners();
  }

  // A press to confirm is held back, asked, and pressed again once accepted.
  private onClick = (event: MouseEvent): void => {
    if (this.confirmed) {
      return;
    }

    this.logAgentEvent(`Pressed "${this.getAgentLabel() ?? 'button'}"`, { key: 'pressed' });

    if (!this.el.dataset.confirmMessage || this.submits()) {
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
    void this.press();
  };

  // Whether the press went through: false when the confirmation was refused.
  async press(): Promise<boolean> {
    if (!(await confirmAskFor(this.app, this.el))) {
      return false;
    }

    this.pressConfirmed();

    return true;
  }

  // Pressed as already confirmed: this button lets it through, and so does
  // the form it sends, told the way ConfirmService tells it.
  private pressConfirmed(): void {
    const button = this.el as HTMLButtonElement;
    this.confirmed = true;

    if (this.submits()) {
      button.form.dataset.confirmState = 'confirmed';
    }

    try {
      button.click();
    } finally {
      this.confirmed = false;

      if (this.submits()) {
        delete button.form.dataset.confirmState;
      }
    }
  }

  private submits(): boolean {
    const button = this.el as HTMLButtonElement;

    return button.type === 'submit' && Boolean(button.form);
  }

  // Decided once the event has gone all the way up: a submit that something
  // above takes over, to send it in the background, leaves the page where it
  // is, and a button waiting for a navigation that never comes would spin for
  // ever. Whoever took it over says when it is busy.
  private onSubmit = (event: SubmitEvent): void => {
    window.setTimeout(() => {
      if (!event.defaultPrevented) {
        this.setLoading(true);
      }
    });
  };

  // The text it copies, the address it shares: given, or what its target
  // holds as it reads when pressed.
  private get actionValue(): string {
    const { buttonActionValue, buttonActionTarget } = this.el.dataset;

    if (buttonActionValue !== undefined) {
      return buttonActionValue;
    }

    return (buttonActionTarget && document.getElementById(buttonActionTarget)?.textContent?.trim()) || window.location.href;
  }

  private onAction = async (): Promise<void> => {
    const value = this.actionValue;

    if (this.el.dataset.buttonAction === 'share') {
      const data: ShareData = { url: value, title: document.title };

      // The system's own sheet where the browser has one: it says itself
      // how it went. Closed without sharing, nothing to say either.
      if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
        await navigator.share(data).catch(() => {});

        return;
      }
    }

    this.actionDone(await clipboardCopy(value));
  };

  // How its action went: its glyph a check — or a cross — for a moment, said
  // under the pointer, aloud, and in a toast when asked.
  private actionDone(done: boolean): void {
    const button = this.el as HTMLButtonElement;
    const said = (done ? button.dataset.buttonActionDone : button.dataset.buttonActionFailed) ?? '';
    const status = button.querySelector('.button--action-status');
    const title = button.getAttribute('title');

    button.classList.toggle('is-done', done);
    button.classList.toggle('is-failed', !done);
    button.setAttribute('title', said);
    if (status) {
      status.textContent = said;
    }

    if (button.dataset.buttonActionToast !== undefined) {
      this.app.services.toast?.show({ type: done ? 'success' : 'error', message: said });
    }

    window.clearTimeout(this.actionTimer);
    this.actionTimer = window.setTimeout(() => {
      button.classList.remove('is-done', 'is-failed');
      title === null ? button.removeAttribute('title') : button.setAttribute('title', title);
      if (status) {
        status.textContent = '';
      }
    }, BUTTON_ACTION_FEEDBACK);
  }

  setLoading(loading: boolean): void {
    buttonSetLoading(this.el as HTMLButtonElement, loading);
  }

  public getAgentState(): Record<string, any> {
    const button = this.el as HTMLButtonElement;

    const pressed = this.el.getAttribute('aria-pressed');
    const expanded = this.el.getAttribute('aria-expanded');

    return {
      disabled: button.disabled,
      submits: this.submits(),
      confirms: Boolean(this.el.dataset.confirmMessage),
      // What it does by itself, and with what: the text it copies, the
      // address it shares.
      ...(this.el.dataset.buttonAction ? { action: this.el.dataset.buttonAction, value: this.actionValue } : {}),
      // A toggle of a bar of icons, on or off (`pressed`); a button folding
      // what it controls, unfolded or not (`expanded`).
      ...(pressed === null ? {} : { pressed: pressed === 'true' }),
      ...(expanded === null ? {} : { expanded: expanded === 'true' }),
    };
  }

  public getAgentActions(): AgentActionsImplementation {
    return {
      click: async () => {
        const button = this.el as HTMLButtonElement;
        const clicked = this.getAgentLabel();

        if (button.disabled) {
          throw new AgentToolError('disabled', { button: clicked ?? null });
        }

        await rippleAgentPress(this.app, button);

        // Asked before leaving — the button's question, else its form's, as
        // ConfirmService asks it: pressed as confirmed, the form asks no
        // more. A refused confirmation keeps the page.
        if (this.submits()) {
          if (!(await confirmAskFor(this.app, button.dataset.confirmMessage ? button : button.form))) {
            return { clicked, refused: true };
          }

          return new AgentNavigation(() => this.pressConfirmed(), { clicked });
        }

        return (await this.press()) ? { clicked } : { clicked, refused: true };
      },
    };
  }
}
