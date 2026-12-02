import type { AgentActionsImplementation } from '@wexample/symfony-loader/js/Interfaces/AgentComponentInterface';
import Field from '../../js/Class/Field';
import OverlayService from '@wexample/symfony-design-system/js/Services/OverlayService';
import KeyboardService from '@wexample/symfony-loader/js/Services/KeyboardService';
import { floatingPlace } from '../../js/Helper/FloatingHelper';
import { formElementResolveUrl } from '../../js/Helper/FormDefinitionHelper';
import { optionsFetch, type Option } from '../../js/Helper/OptionsHelper';
import {
  ASSISTANCE_STEP_DELAY_MS,
  assistanceWait,
  type AssistanceWriteOptions,
} from '@wexample/js-api/Helper/Assistance';

export default class extends Field {
  public overlayUseBackdrop = false;

  private triggerEl?: HTMLButtonElement;
  private dropdownEl?: HTMLElement;
  private listEl?: HTMLElement;
  private hiddenEl?: HTMLSelectElement;
  // The form whose fields the options follow (`data-options-url`), and the
  // address they were last read at.
  private followedForm: HTMLFormElement | null = null;
  private sourcedFrom: string | null | undefined = undefined;
  private overlayService?: OverlayService;
  private keyboardService?: KeyboardService;

  protected async activateListeners(): Promise<void> {
    await super.activateListeners();

    this.triggerEl  = this.el.querySelector('.select--trigger') as HTMLButtonElement;
    this.dropdownEl = this.el.querySelector('.select--dropdown') as HTMLElement;
    this.listEl     = this.el.querySelector('.select--list') as HTMLElement;
    this.hiddenEl   = this.el.querySelector('select.select--native') as HTMLSelectElement;

    this.overlayService  = this.app.getServiceOrFail(OverlayService) as OverlayService;
    this.keyboardService = this.app.getServiceOrFail(KeyboardService) as KeyboardService;

    this.overlayService.register(this);

    // The list opens in the top layer, over the page and out of whatever
    // clips or scrolls around the field — a block, a modal's body —, placed
    // under it, or over it when the window ends first.
    this.dropdownEl?.setAttribute('popover', 'manual');

    this.triggerEl?.addEventListener('click', this.onTriggerClick);
    this.listEl?.addEventListener('click', this.onOptionClick);

    this.keyboardService.registerKeyDown(this, KeyboardService.KEY_ESCAPE, () => {
      if (this.overlayIsOpen()) {
        this.close();
        return true;
      }
      return false;
    });

    // Options following another field (`data-options-url`, `__field:<name>__`):
    // read again as the form changes.
    if (this.el.dataset.optionsUrl) {
      this.followedForm = this.el.closest('form');
      this.followedForm?.addEventListener('change', this.followSource);
      this.followedForm?.addEventListener('select:change', this.followSource);
      this.followSource();
    }

    // Sync custom UI from native select's current value (handles browser auto-selection of first option).
    const initialValue = this.hiddenEl?.value;
    if (initialValue) {
      this.applySelection(initialValue);
    }
  }

  protected async deactivateListeners(): Promise<void> {
    this.overlayService?.unregister(this);
    this.keyboardService?.unregisterOwner(this);

    this.triggerEl?.removeEventListener('click', this.onTriggerClick);
    this.listEl?.removeEventListener('click', this.onOptionClick);
    this.followedForm?.removeEventListener('change', this.followSource);
    this.followedForm?.removeEventListener('select:change', this.followSource);
  }

  // The fields the options follow changed: read again where they now lead,
  // and the value held left for the first option when they no longer hold it.
  // Read once on arriving, the value as the page gave it.
  private followSource = async (event?: Event): Promise<void> => {
    if (event?.target instanceof Node && this.el.contains(event.target)) {
      return;
    }

    const url = formElementResolveUrl(this.el.dataset.optionsUrl, this.followedForm);

    if (url === this.sourcedFrom) {
      return;
    }

    const arriving = this.sourcedFrom === undefined;
    this.sourcedFrom = url;
    const options = url ? await optionsFetch(url, '') : [];

    if (url !== this.sourcedFrom) {
      return;
    }

    this.drawOptions(options);

    const current = String(this.fieldValue ?? '');

    if (!arriving && !options.some((option) => option.value === current)) {
      const first = options[0]?.value ?? '';
      this.applySelection(first);
      this.el.dispatchEvent(new CustomEvent('select:change', { bubbles: true, detail: { value: first } }));
    } else {
      this.applySelection(current);
    }
  };

  // Its options drawn anew, the empty one kept: in the list and in the select posted.
  private drawOptions(options: Option[]): void {
    this.listEl?.querySelectorAll('.select--option:not([data-value=""]), .select--group-label').forEach((item) => item.remove());
    this.hiddenEl?.querySelectorAll('option:not([value=""])').forEach((item) => item.remove());

    options.forEach((option) => {
      const item = document.createElement('li');
      item.className = 'select--option';
      item.setAttribute('role', 'option');
      item.dataset.value = option.value;
      item.setAttribute('aria-selected', 'false');
      item.textContent = option.label;
      this.listEl?.appendChild(item);
      this.hiddenEl?.appendChild(new Option(option.label, option.value));
    });
  }

  public overlayIsOpen(): boolean {
    return this.dropdownEl ? !this.dropdownEl.hidden : false;
  }

  public overlayGetElement(): HTMLElement | null {
    return this.dropdownEl || null;
  }

  public overlayGetFocusTarget(): HTMLElement | null {
    return this.triggerEl || null;
  }

  public overlayOnClickOutside(_event: MouseEvent): void {
    this.close();
  }

  // When the dropdown is already open, OverlayService.onDocumentPointerDown fires
  // before this click event and calls overlayOnClickOutside → close().
  // So here we only need to handle the "closed → open" case.
  private onTriggerClick = (): void => {
    if (!this.overlayIsOpen()) {
      this.open();
    }
  };

  private open(): void {
    if (!this.dropdownEl) return;
    this.dropdownEl.hidden = false;
    this.dropdownEl.showPopover?.();
    this.place();
    window.addEventListener('scroll', this.place, true);
    window.addEventListener('resize', this.place);
    this.triggerEl?.setAttribute('aria-expanded', 'true');
    this.overlayService?.setActive(this);
  }

  private close(): void {
    if (!this.dropdownEl) return;
    window.removeEventListener('scroll', this.place, true);
    window.removeEventListener('resize', this.place);
    if (this.dropdownEl.matches(':popover-open')) this.dropdownEl.hidePopover();
    this.dropdownEl.hidden = true;
    this.triggerEl?.setAttribute('aria-expanded', 'false');
    this.overlayService?.clearActive(this);
  }

  // As wide as the field at least, and kept beside it while the page moves.
  private place = (event?: Event): void => {
    if (!this.dropdownEl || !this.triggerEl) return;
    // The list scrolling its own options moves nothing.
    if (event?.target instanceof Node && this.dropdownEl.contains(event.target)) return;

    this.dropdownEl.style.minWidth = `${this.triggerEl.offsetWidth}px`;
    floatingPlace(this.triggerEl, this.dropdownEl, { placement: 'bottom', align: 'start', offset: 4 });
  };

  private onOptionClick = (e: Event): void => {
    const option = (e.target as HTMLElement).closest<HTMLElement>('.select--option');
    if (!option) return;

    const value = option.dataset.value ?? '';
    this.applySelection(value);
    this.el.dispatchEvent(new CustomEvent('select:change', { bubbles: true, detail: { value } }));
    this.close();
  };

  /**
   * An option is not spelled out. The list opens, the option is taken, the list
   * closes — what a person would have been seen doing, at a pace that can be
   * followed.
   */
  protected async writeValueAssisted(
    value: unknown,
    options: AssistanceWriteOptions
  ): Promise<void> {
    const target = String(value ?? '');
    const delay = options.delayMs === 0 ? 0 : ASSISTANCE_STEP_DELAY_MS;

    this.open();
    await assistanceWait(delay, options.signal);

    this.applySelection(target);
    this.el.dispatchEvent(
      new CustomEvent('select:change', { bubbles: true, detail: { value: target } })
    );

    await assistanceWait(delay, options.signal);
    this.close();
  }

  // The choices, as the agent may name them: by value or by label.
  private readChoices(): { value: string; label: string }[] {
    return Array.from(this.listEl?.querySelectorAll<HTMLElement>('.select--option') ?? [])
      .map((option) => ({ value: option.dataset.value ?? '', label: option.textContent?.trim() ?? '' }));
  }

  get fieldValue(): unknown {
    return this.hiddenEl?.value ?? this.el.dataset.value ?? '';
  }

  public getAgentState(): Record<string, any> {
    const choices = this.readChoices();
    const value = String(this.fieldValue);

    return {
      ...super.getAgentState(),
      label: choices.find((choice) => choice.value === value)?.label ?? '',
      choices: choices.filter((choice) => choice.value !== '').map((choice) => choice.label === choice.value ? choice.value : `${choice.value} (${choice.label})`),
    };
  }

  // `set` takes a choice's value or its label; `choose` is the same, said
  // as the contract says it.
  public getAgentActions(): AgentActionsImplementation {
    const choose = async ({ value, option }: Record<string, any>) => {
      const wanted = String(option ?? value ?? '').toLowerCase();
      const choice = this.readChoices().find((candidate) => candidate.value.toLowerCase() === wanted
        || candidate.label.toLowerCase() === wanted);

      if (!choice) {
        throw new Error(`No choice "${option ?? value}": ${this.readChoices().map((candidate) => candidate.label).join(', ')}.`);
      }

      await this.setValueAssisted(choice.value);

      return { value: choice.value, label: choice.label };
    };

    return { ...super.getAgentActions(), set: choose, choose };
  }

  private applySelection(value: string): void {
    this.listEl?.querySelectorAll<HTMLElement>('.select--option').forEach((opt) => {
      const isSelected = opt.dataset.value === value;
      opt.classList.toggle('select--option--selected', isSelected);
      opt.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });

    const selectedOpt = this.listEl?.querySelector<HTMLElement>(`.select--option[data-value="${CSS.escape(value)}"]`);
    const label = selectedOpt?.textContent?.trim() ?? '';

    const labelEl = this.triggerEl?.querySelector('.select--trigger-label');
    if (labelEl) labelEl.textContent = label;
    if (this.hiddenEl) this.hiddenEl.value = value;
    this.el.dataset.value = value;
  }
}
