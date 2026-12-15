import Component from '@wexample/symfony-loader/js/Class/Component';
import type { AgentActionsImplementation } from '@wexample/symfony-loader/js/Interfaces/AgentComponentInterface';
import type { FieldControllerInterface } from '@wexample/js-api/Vue/FieldControllerInterface';
import {
  assistanceWriteText,
  type AssistanceWriteOptions,
} from '@wexample/js-api/Helper/Assistance';
import {
  FORM_FIELD_COLLECT,
  FORM_FIELD_HOST,
  FORM_FIELD_READY,
  FORM_FIELD_REGISTER,
  FORM_FIELD_UNREGISTER,
} from '@wexample/symfony-loader/js/Constants/FormEvents';
import { formFieldChangeTell, formFieldChangeWatch, type FormFieldChange } from '@wexample/symfony-loader/js/Helper/FormFieldChangeHelper';
import { agentFieldState, agentFieldValue, agentFieldWritten, type AgentFieldFacts } from '../Helper/AgentFieldHelper';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

// Controls a person writes into character by character, and which therefore get
// their assisted value spelled out rather than dropped in.
const TEXT_INPUT_TYPES = ['text', 'email', 'url', 'search', 'tel', 'password'];

const pad = (value: number): string => String(value).padStart(2, '0');

/**
 * The shape a date control reads, from a date.
 *
 * A caller handing a string has already written it the way the control wants;
 * one handing a Date means an instant, and an instant read by these controls is
 * a local one — going through an ISO string would move it by the timezone.
 */
const dateControlValue = (type: string, value: unknown): string => {
  if (typeof value === 'string') {
    return value;
  }

  const date = value instanceof Date ? value : new Date(value as number);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;

  if (type === 'date') {
    return day;
  }

  if (type === 'time') {
    return time;
  }

  return `${day}T${time}`;
};

export default abstract class Field extends Component implements FieldControllerInterface {
  private formEl: HTMLFormElement | null = null;
  private assisted: boolean = false;
  private assistanceAbort: AbortController | null = null;
  private counterControl: HTMLInputElement | HTMLTextAreaElement | null = null;
  private stopChangeWatch: (() => void) | null = null;
  private counterEl: HTMLElement | null = null;
  // Who follows the field's value: what extends it (onFieldChange).
  private changeListeners: Set<(value: unknown) => void> = new Set();

  // Where the field's own control stands: its line in the field's frame when
  // it is extended (css/shapes/form/frame) — what extends it, drawn in the
  // field too, holds controls of its own —, the field itself else.
  protected get controlRoot(): HTMLElement {
    return this.el.querySelector<HTMLElement>('.form--control-main') ?? this.el;
  }

  get fieldName(): string {
    return (this.controlRoot.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[name]'))?.name ?? '';
  }

  // The name of the form the field stands in, null in none.
  get formName(): string | null {
    return this.formEl?.getAttribute('name') ?? null;
  }

  // ─── For what extends the field (FieldExtensionHostHelper) ───────────────

  // Told each time the field's value changes — typed, picked, written —,
  // with the value. Returns the way to stop being told.
  public onFieldChange(listener: (value: unknown) => void): () => void {
    this.changeListeners.add(listener);

    return () => this.changeListeners.delete(listener);
  }

  // The field given a value at once, as if typed whole: what follows it —
  // its form, its editor — told.
  public writeFieldValue(value: unknown): void {
    const control = this.assistedControl;

    if (!control) {
      return;
    }

    if (control instanceof HTMLInputElement && (control.type === 'checkbox' || control.type === 'radio')) {
      control.checked = Boolean(value);
    } else {
      control.value = String(value ?? '');
    }

    this.notifyChanged(control);
  }

  // The control stepping aside for what stands in for it — an expression's
  // editor —: its line hidden, its controls disabled, so that what is named
  // as it is what the form posts.
  public setControlAside(aside: boolean): void {
    const line = this.el.querySelector<HTMLElement>('.field-frame > .form--control');

    if (!line) {
      return;
    }

    line.hidden = aside;
    line.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea, button')
      .forEach((control) => { control.disabled = aside; });
  }

  private onHostAsked = (event: Event): void => {
    (event as CustomEvent).detail.field = this;
    event.stopPropagation();
  };

  // A change of the field's own control — not of what extends it, standing
  // in the field too.
  private onControlChange = (event: Event): void => {
    if (this.changeListeners.size && this.controlRoot.contains(event.target as Node)) {
      this.changeListeners.forEach((listener) => listener(this.fieldValue));
    }
  };

  // What the field is set to, as the form would send it: a box ticked or
  // not, a choice's value, a text. A field made of several controls says it
  // its own way.
  get fieldValue(): unknown {
    const control = this.assistedControl;

    if (control instanceof HTMLInputElement && (control.type === 'checkbox' || control.type === 'radio')) {
      return control.checked;
    }

    return control?.value ?? '';
  }

  // What the field holds once written — and, in a form, that nothing is
  // saved until the form is sent.
  protected agentValueState(): Record<string, any> {
    return agentFieldWritten(this.fieldValue, Boolean(this.formEl), this.isAgentSecret());
  }

  // What an agent reads of the field: its name, what it holds, whether it
  // is wanted, and what the form said of its last value. A kind of field
  // adds its own — the choices of a select.
  public getAgentState(): Record<string, any> {
    return agentFieldState(this.agentFieldFacts());
  }

  // What the field is, as an agent reads it — the same facts the vue's
  // drawing gives (AgentFieldHelper).
  protected agentFieldFacts(): AgentFieldFacts {
    const control = this.assistedControl;

    return {
      name: this.fieldName,
      value: this.fieldValue,
      required: Boolean(control?.required),
      disabled: Boolean(control?.disabled),
      errors: Array.from(this.el.querySelectorAll('.form--field-errors li')).map((item) => item.textContent?.trim() ?? ''),
      secret: this.isAgentSecret(),
    };
  }

  // A password: never told to an agent.
  protected isAgentSecret(): boolean {
    const control = this.assistedControl;

    return control instanceof HTMLInputElement && control.type === 'password';
  }

  // What an agent does to the field (the `.ai.yml` beside each kind): set
  // as a person would — spelled out, picked —, the field framed meanwhile.
  public getAgentActions(): AgentActionsImplementation {
    return {
      get: () => agentFieldValue(this.fieldValue, this.isAgentSecret()),
      set: async ({ value }) => {
        if (value === undefined) {
          throw new AgentToolError('value_required');
        }

        await this.setValueAssisted(value);

        return this.agentValueState();
      },
      clear: async () => {
        await this.setValueAssisted('');

        return this.agentValueState();
      },
    };
  }

  protected async activateListeners(): Promise<void> {
    await super.activateListeners();

    this.formEl = this.el.closest('form');
    // Listen to loading:start (not submit) so inputs are disabled
    // after the POST is already sent. Disabled fields are excluded from form
    // data — disabling on submit would empty the POST.
    this.formEl?.addEventListener('loading:start', this.onFormLoadingStart);
    this.formEl?.addEventListener('loading:end', this.onFormLoadingEnd);
    this.el.addEventListener('change', this.onUserChange);

    // A form ready after this field asks for its fields; one ready before hears
    // the announcement. Whichever comes second finds the first.
    document.addEventListener(FORM_FIELD_COLLECT, this.onFormCollect);
    this.announceToForm();
    // What extends the field asks whose it is; one that asked before the
    // field was ready hears it now.
    this.el.addEventListener(FORM_FIELD_HOST, this.onHostAsked);
    ['input', 'change', 'select:change'].forEach((type) => this.el.addEventListener(type, this.onControlChange));
    document.dispatchEvent(new CustomEvent(FORM_FIELD_READY, { detail: { field: this } }));
    this.counterActivate();
    // Each change of its controls told to its form (`form-field:change`), as
    // a vue's field tells it.
    this.stopChangeWatch = formFieldChangeWatch(this.el, () => this.fieldName);
  }

  // A change the field made of itself, in answer to another's: told as such
  // (`reaction`), so no field answers it in turn.
  protected tellFieldReaction(value: string, change: Partial<FormFieldChange> = {}): void {
    if (this.fieldName) {
      formFieldChangeTell(this.el, { name: this.fieldName, value, settled: true, ...change, reaction: true });
    }
  }

  protected async deactivateListeners(): Promise<void> {
    await super.deactivateListeners();
    this.stopChangeWatch?.();
    this.stopChangeWatch = null;

    this.formEl?.removeEventListener('loading:start', this.onFormLoadingStart);
    this.formEl?.removeEventListener('loading:end', this.onFormLoadingEnd);
    this.el.removeEventListener('change', this.onUserChange);
    this.el.removeEventListener(FORM_FIELD_HOST, this.onHostAsked);
    ['input', 'change', 'select:change'].forEach((type) => this.el.removeEventListener(type, this.onControlChange));
    this.changeListeners.clear();
    document.removeEventListener(FORM_FIELD_COLLECT, this.onFormCollect);
    this.counterControl?.removeEventListener('input', this.counterUpdate);
    this.counterEl?.remove();

    this.el.dispatchEvent(new CustomEvent(FORM_FIELD_UNREGISTER, {
      bubbles: true,
      detail: { field: this },
    }));
  }

  /**
   * Says what this field is called to whatever form holds it. The event travels
   * up, so the field needs to know nothing about the form — not even that there
   * is one.
   */
  private announceToForm(): void {
    if (!this.fieldName) {
      return;
    }

    this.el.dispatchEvent(new CustomEvent(FORM_FIELD_REGISTER, {
      bubbles: true,
      detail: { field: this },
    }));
  }

  /**
   * A text with a length limit — the `maxlength` symfony-forms sets from a
   * Length constraint — says, on its label's line, how much of it is used. Said aloud
   * only near the end, where it starts to matter.
   */
  private counterActivate(): void {
    const control = this.el.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      'textarea[maxlength], input[maxlength]:not([type="hidden"]):not([type="number"])'
    );

    if (!control || control.maxLength <= 0) {
      return;
    }

    this.counterControl = control;
    this.counterEl = document.createElement('div');
    this.counterEl.className = 'form--counter';
    // Held by the group, which sets it on its label's line.
    (control.closest('.form--group') ?? this.el).appendChild(this.counterEl);
    control.addEventListener('input', this.counterUpdate);
    this.counterUpdate();
  }

  private counterUpdate = (): void => {
    const control = this.counterControl!;
    const max = control.maxLength;
    const length = control.value.length;
    const near = length >= max * 0.9;

    this.counterEl!.textContent = `${length} / ${max}`;
    this.counterEl!.classList.toggle('is-near', near);
    this.counterEl!.classList.toggle('is-full', length >= max);
    this.counterEl!.setAttribute('aria-live', near ? 'polite' : 'off');
  };

  private onFormCollect = (event: Event): void => {
    const form = event.target;

    if (form instanceof HTMLElement && form.contains(this.el)) {
      this.announceToForm();
    }
  };

  // Said once the reader is done with the field — on change, not at each
  // key —, without what was typed: that the field was edited is enough.
  private onUserChange = (): void => {
    this.logAgentEvent(`Edited the field "${this.getAgentLabel() ?? this.fieldName}"`, { key: 'edited' });
  };

  private onFormLoadingStart = (): void => {
    // Whatever an agent was still writing lands at once: a form leaving with a
    // pulsing field behind it reads as something having gone wrong.
    this.assistanceDeactivate();
    this.disable();
  };

  private onFormLoadingEnd = (): void => {
    this.enable();
  };

  public disable(): void {
    this.el
      .querySelectorAll('input:not([type="submit"]), textarea, select, button:not([type="submit"])')
      .forEach((el) => {
        (el as HTMLInputElement).disabled = true;
      });
    this.el.classList.add('is-disabled');
  }

  public enable(): void {
    this.el
      .querySelectorAll('input:not([type="submit"]), textarea, select, button:not([type="submit"])')
      .forEach((el) => {
        (el as HTMLInputElement).disabled = false;
      });
    this.el.classList.remove('is-disabled');
  }

  public get isAssisted(): boolean {
    return this.assisted;
  }

  /**
   * Hands the field over. The whole group goes inert rather than each control
   * being locked one by one: what is being written is not to be argued with, and
   * a field made `disabled` would drop out of the submission along with the value
   * that was just written into it.
   */
  public assistanceActivate(): void {
    if (this.assisted) {
      return;
    }

    this.assisted = true;
    this.el.classList.add('is-assisted');
    this.el.inert = true;
  }

  public assistanceDeactivate(): void {
    if (!this.assisted) {
      return;
    }

    // Whatever was still being written lands on its value at once.
    this.assistanceAbort?.abort();
    this.assistanceAbort = null;
    this.assisted = false;
    this.el.classList.remove('is-assisted');
    this.el.inert = false;
  }

  public async setValueAssisted(
    value: unknown,
    options: AssistanceWriteOptions = {}
  ): Promise<void> {
    this.assistanceActivate();

    const controller = new AbortController();
    this.assistanceAbort = controller;

    try {
      await this.writeValueAssisted(value, { ...options, signal: controller.signal });
    } finally {
      this.assistanceDeactivate();
    }
  }

  /**
   * How this field spells a value out. The common controls are handled here;
   * a field that is not one of them — a custom select, a picker — says so by
   * overriding this and nothing else.
   */
  protected async writeValueAssisted(
    value: unknown,
    options: AssistanceWriteOptions
  ): Promise<void> {
    const control = this.assistedControl;

    if (!control) {
      return;
    }

    if (control instanceof HTMLInputElement
      && (control.type === 'checkbox' || control.type === 'radio')) {
      // A box ticked or not, as an agent may write it in words: `"false"`,
      // `"0"` are no, where `Boolean()` would read any word as yes.
      control.checked = typeof value === 'string'
        ? !['', '0', 'false', 'off', 'no'].includes(value.trim().toLowerCase())
        : Boolean(value);
      this.notifyChanged(control);

      return;
    }

    if (control instanceof HTMLSelectElement) {
      control.value = String(value ?? '');
      this.notifyChanged(control);

      return;
    }

    if (control instanceof HTMLInputElement
      && ['date', 'time', 'datetime-local', 'month', 'week'].includes(control.type)) {
      control.value = dateControlValue(control.type, value);
      this.notifyChanged(control);

      return;
    }

    const text = String(value ?? '');

    if (control instanceof HTMLTextAreaElement
      || (control instanceof HTMLInputElement && TEXT_INPUT_TYPES.includes(control.type))) {
      await assistanceWriteText(
        (written) => {
          control.value = written;
          control.dispatchEvent(new Event('input', { bubbles: true }));
        },
        text,
        options
      );
      this.notifyChanged(control);

      return;
    }

    (control as HTMLInputElement).value = text;
    this.notifyChanged(control);
  }

  /**
   * The one control the field stands for. A field holding several — a radio
   * group — answers with none and writes its value its own way.
   */
  protected get assistedControl(): HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null {
    return this.controlRoot.querySelector('input:not([type="hidden"]), textarea, select');
  }

  protected notifyChanged(control: HTMLElement): void {
    control.dispatchEvent(new Event('input', { bubbles: true }));
    control.dispatchEvent(new Event('change', { bubbles: true }));
  }

  public setErrors(errors: string[]): void {
    this.clearErrors();
    if (!errors.length) {
      return;
    }

    const container = document.createElement('div');
    container.className = 'form--field-errors';
    const list = document.createElement('ul');
    errors.forEach((message) => {
      const item = document.createElement('li');
      item.textContent = message;
      list.appendChild(item);
    });
    container.appendChild(list);
    this.el.appendChild(container);
    this.el.classList.add('has-error');
  }

  public clearErrors(): void {
    this.el.querySelectorAll('.form--field-errors').forEach((el) => el.remove());
    this.el.classList.remove('has-error');
  }
}
