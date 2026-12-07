import AppService from '@wexample/symfony-loader/js/Class/AppService';
import ComponentsService from '@wexample/symfony-loader/js/Services/ComponentsService';
import LocaleService from '@wexample/symfony-loader/js/Services/LocaleService';
import { focusTrapCanReturn } from '../Helper/FocusTrapHelper';

export const CONFIRM_RESPONSE_YES = 'yes';
export const CONFIRM_RESPONSE_NO = 'no';
export const CONFIRM_RESPONSE_OK = 'ok';
export const CONFIRM_RESPONSE_CANCEL = 'cancel';
export const CONFIRM_RESPONSE_YES_ALL = 'yes_all';
export const CONFIRM_RESPONSE_CONTINUE = 'continue';

type ConfirmAction = {
  key: string;
  value: string;
  label: string;
  role?: 'primary' | 'secondary' | 'destructive';
  keepOpen?: boolean;
};

type ConfirmPreset =
  | 'yes_no'
  | 'ok_cancel'
  | 'yes_no_all'
  | 'continue_cancel';

type ConfirmOptions = {
  title?: string;
  message: string;
  preset?: ConfirmPreset;
  actions?: ConfirmAction[];
  stackId?: string;
  position?: 'tl' | 'tr' | 'bl' | 'br';
  toast?: boolean;
};

interface ConfirmInstance {
  overlayOpen?: () => void;
  overlayClose?: () => Promise<void>;
  closeWithAnimation?: () => Promise<void>;
  exit?: (...args: unknown[]) => unknown;
}

export default class ConfirmService extends AppService {
  public static serviceName: string = 'confirm';
  // The words of a form's question, when the form names none.
  public static dependencies: typeof AppService[] = [LocaleService];
  private instances: Set<ConfirmInstance> = new Set();

  private presets: Record<ConfirmPreset, ConfirmAction[]> = {
    yes_no: [
      { key: 'y', value: CONFIRM_RESPONSE_YES, label: 'Yes', role: 'primary' },
      { key: 'n', value: CONFIRM_RESPONSE_NO, label: 'No', role: 'secondary' },
    ],
    ok_cancel: [
      { key: 'y', value: CONFIRM_RESPONSE_OK, label: 'Ok', role: 'primary' },
      { key: 'n', value: CONFIRM_RESPONSE_CANCEL, label: 'Cancel', role: 'secondary' },
    ],
    yes_no_all: [
      { key: 'y', value: CONFIRM_RESPONSE_YES, label: 'Yes', role: 'primary' },
      { key: 'Y', value: CONFIRM_RESPONSE_YES_ALL, label: 'Yes for all', role: 'secondary' },
      { key: 'n', value: CONFIRM_RESPONSE_NO, label: 'No', role: 'secondary' },
    ],
    continue_cancel: [
      { key: 'y', value: CONFIRM_RESPONSE_CONTINUE, label: 'Continue', role: 'primary' },
      { key: 'n', value: CONFIRM_RESPONSE_CANCEL, label: 'Cancel', role: 'secondary' },
    ],
  };

  registerHooks() {
    return {
      app: {
        hookInit: () => {
          // Captured, so the question comes before whatever else sends the
          // form — an ajax submission listening on the form itself.
          document.addEventListener('submit', this.onSubmit, true);
          // Captured too: asked before whatever follows the link — the page, a zone holding it.
          document.addEventListener('click', this.onLinkClick, true);
        },
      },
    };
  }

  /**
   * A form, or the button sending it, carrying `data-confirm-message` asks
   * before it goes: the safe answer holds the focus, the other one names the
   * action (`data-confirm-accept`), `data-confirm-title` heads the question.
   * Answered yes, the form is sent as it would have been, by the same button.
   */
  private onSubmit = async (event: SubmitEvent): Promise<void> => {
    const form = event.target;
    const submitter = event.submitter as HTMLElement | null;

    if (!(form instanceof HTMLFormElement) || form.dataset.confirmState === 'confirmed') {
      return;
    }

    const source = submitter?.dataset.confirmMessage ? submitter : (form.dataset.confirmMessage ? form : null);

    if (!source) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (!(await this.askFor(source))) {
      return;
    }

    form.dataset.confirmState = 'confirmed';
    form.requestSubmit(submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement ? submitter : undefined);
    delete form.dataset.confirmState;
  };

  /**
   * A link carrying `data-confirm-message` asks as a form does, before it is
   * followed: answered yes, it is followed as it would have been — by the
   * page, or the zone holding it.
   */
  private onLinkClick = async (event: MouseEvent): Promise<void> => {
    const link = (event.target as HTMLElement | null)?.closest?.('a[data-confirm-message]') as HTMLAnchorElement | null;

    if (!link || link.dataset.confirmState === 'confirmed') {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (!(await this.askFor(link))) {
      return;
    }

    link.dataset.confirmState = 'confirmed';
    link.click();
    delete link.dataset.confirmState;
  };

  /** The question an element carries (`data-confirm-*`), asked: whether it was answered yes. */
  private async askFor(source: HTMLElement): Promise<boolean> {
    const locale = this.app.getServiceOrFail(LocaleService) as LocaleService;
    const domain = 'WexampleSymfonyDesignSystemBundle.common.system::frontend.confirm.';
    const answer = await this.confirm({
      title: source.dataset.confirmTitle || undefined,
      message: source.dataset.confirmMessage,
      actions: [
        { key: 'y', value: CONFIRM_RESPONSE_YES, label: source.dataset.confirmAccept || locale.trans(`${domain}accept`), role: 'destructive' },
        { key: 'n', value: CONFIRM_RESPONSE_NO, label: source.dataset.confirmCancel || locale.trans(`${domain}cancel`), role: 'secondary' },
      ],
    });

    return answer === CONFIRM_RESPONSE_YES;
  }

  async confirm(options: ConfirmOptions): Promise<string> {
    return this.showConfirm({ ...options, toast: false });
  }

  async confirmToast(options: ConfirmOptions): Promise<string> {
    return this.showConfirm({ ...options, toast: true });
  }

  private async showConfirm(options: ConfirmOptions): Promise<string> {
    const actions = options.actions || this.presets[options.preset || 'yes_no'];
    const service = this.app.getServiceOrFail(ComponentsService) as ComponentsService;
    const mountTarget = this.getMountTarget(options);
    // Given back once answered: the button or the row the question came from.
    const returnFocusEl = options.toast ? null : document.activeElement;
    let instance: ConfirmInstance | null = null;
    let resolveConfirm!: (value: string) => void;

    const confirmation = new Promise<string>((resolve) => {
      resolveConfirm = resolve;
    });

    const component = await Promise.resolve(
      service.createComponentFromTemplate(
        '@WexampleSymfonyDesignSystemBundle/components/confirm',
        {
          title: options.title,
          message: options.message,
          actions,
          variant: options.toast ? 'toast' : 'overlay',
          onResolve: async (action: ConfirmAction | string) => {
            const resolvedAction: ConfirmAction =
              typeof action === 'string'
                ? { key: '', value: action, label: action }
                : action;
            resolveConfirm(resolvedAction.value);
            if (instance && !resolvedAction.keepOpen) {
              await this.closeInstance(instance, options.toast);

              if (focusTrapCanReturn(returnFocusEl)) {
                returnFocusEl.focus({ preventScroll: true });
              }
            }
          },
        },
        this.app.layout,
        mountTarget
      )
    );

    if (!component) {
      resolveConfirm(CONFIRM_RESPONSE_CANCEL);
      return confirmation;
    }

    instance = component.instance as ConfirmInstance;
    this.trackInstance(instance);

    if (!options.toast && instance?.overlayOpen) {
      instance.overlayOpen();
    }

    return confirmation;
  }

  public async closeAll(): Promise<void> {
    const instances = Array.from(this.instances);
    await Promise.all(
      instances.map((instance) => this.closeInstance(instance, false))
    );
    this.instances.clear();
  }

  private async closeInstance(instance: ConfirmInstance, toast: boolean): Promise<void> {
    if (toast) {
      await instance.closeWithAnimation?.();
      return;
    }

    await instance.overlayClose?.();
  }

  private trackInstance(instance: ConfirmInstance): void {
    if (this.instances.has(instance)) {
      return;
    }
    this.instances.add(instance);
    const originalExit = instance.exit?.bind(instance);
    if (originalExit) {
      instance.exit = async (...args: unknown[]) => {
        this.instances.delete(instance);
        return originalExit(...args);
      };
    }
  }

  private getMountTarget(options: ConfirmOptions): HTMLElement {
    if (options.toast) {
      const stack = document.querySelector('.toast-stack--items') as HTMLElement;
      return stack || document.body;
    }

    return document.body;
  }
}
