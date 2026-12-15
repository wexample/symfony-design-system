import Field from '../../../js/Class/Field';
import { knobCapture, knobDragged, knobKeyed, knobOrigin, knobParsed, knobSnap, knobStyle, knobText, type KnobScale } from '../../../js/Helper/KnobHelper';

// The server field: the knob turned — dragged up and down, by the arrows, the
// page keys, Home and End, by the wheel while it has the focus —, the value
// held by its hidden control, told each step (`input`) and once the gesture
// is over (`change`), as the vue twin tells it. A value written into the
// control from elsewhere — an agent — is drawn as it comes. Double-clicked —
// its caption or itself —, or Enter pressed on it: its value typed into its
// caption, set by Enter or by leaving it, let be by Escape; the entry tells
// nothing of its own, the control tells the value set.
export default class extends Field {
  private knobEl?: HTMLElement;
  private controlEl?: HTMLInputElement;
  private valueEl?: HTMLElement;
  private captionEl?: HTMLElement;
  private entryEl?: HTMLInputElement;
  private scale: KnobScale = { min: 0, max: 100, step: 1 };
  private suffix: string | null = null;
  private turning: { y: number; value: number } | null = null;

  protected async activateListeners(): Promise<void> {
    await super.activateListeners();

    this.knobEl = this.el.querySelector('.knob-input--knob') as HTMLElement;
    this.controlEl = this.el.querySelector('input[type="hidden"]') as HTMLInputElement;
    this.valueEl = this.el.querySelector('.knob-input--value') as HTMLElement;
    this.captionEl = this.el.querySelector('.knob-input--caption') as HTMLElement;
    this.entryEl = this.el.querySelector('.knob-input--entry') as HTMLInputElement;

    if (!this.knobEl || !this.controlEl) {
      return;
    }

    const data = this.knobEl.dataset;
    this.scale = {
      min: Number(data.min ?? 0),
      max: Number(data.max ?? 100),
      step: Number(data.step ?? 1),
      origin: data.origin !== undefined ? Number(data.origin) : null
    };
    this.suffix = data.suffix ?? null;

    this.knobEl.addEventListener('pointerdown', this.onPointerDown);
    this.knobEl.addEventListener('pointermove', this.onPointerMove);
    this.knobEl.addEventListener('pointerup', this.onPointerUp);
    this.knobEl.addEventListener('pointercancel', this.onPointerUp);
    this.knobEl.addEventListener('keydown', this.onKeyDown);
    this.knobEl.addEventListener('wheel', this.onWheel, { passive: false });
    this.knobEl.addEventListener('dblclick', this.edit);
    this.captionEl?.addEventListener('dblclick', this.edit);
    this.entryEl?.addEventListener('keydown', this.onEntryKeyDown);
    this.entryEl?.addEventListener('blur', this.onEntryBlur);
    this.entryEl?.addEventListener('input', this.keepToItself);
    this.entryEl?.addEventListener('change', this.keepToItself);
    this.controlEl.addEventListener('input', this.draw);
    this.controlEl.addEventListener('change', this.draw);
  }

  protected async deactivateListeners(): Promise<void> {
    this.knobEl?.removeEventListener('pointerdown', this.onPointerDown);
    this.knobEl?.removeEventListener('pointermove', this.onPointerMove);
    this.knobEl?.removeEventListener('pointerup', this.onPointerUp);
    this.knobEl?.removeEventListener('pointercancel', this.onPointerUp);
    this.knobEl?.removeEventListener('keydown', this.onKeyDown);
    this.knobEl?.removeEventListener('wheel', this.onWheel);
    this.knobEl?.removeEventListener('dblclick', this.edit);
    this.captionEl?.removeEventListener('dblclick', this.edit);
    this.entryEl?.removeEventListener('keydown', this.onEntryKeyDown);
    this.entryEl?.removeEventListener('blur', this.onEntryBlur);
    this.entryEl?.removeEventListener('input', this.keepToItself);
    this.entryEl?.removeEventListener('change', this.keepToItself);
    this.controlEl?.removeEventListener('input', this.draw);
    this.controlEl?.removeEventListener('change', this.draw);

    await super.deactivateListeners();
  }

  private get editable(): boolean {
    return !this.controlEl?.disabled && this.knobEl?.getAttribute('aria-disabled') !== 'true';
  }

  private get current(): number {
    const value = this.controlEl?.value ?? '';

    return value === '' ? knobOrigin(this.scale) : knobSnap(Number(value), this.scale);
  }

  // The knob as its control holds it: the arc, the pointer, the value said.
  private draw = (): void => {
    if (!this.knobEl) {
      return;
    }

    const value = this.current;
    const text = knobText(value, this.scale, this.suffix);

    Object.entries(knobStyle(value, this.scale)).forEach(([name, angle]) => this.knobEl!.style.setProperty(name, angle));
    this.knobEl.setAttribute('aria-valuenow', String(value));
    this.knobEl.setAttribute('aria-valuetext', text);

    if (this.valueEl) {
      this.valueEl.textContent = text;
    }
  };

  // A value set by the person: held by the control, told each step, then
  // once settled — drawn as the control says it.
  private turnTo(value: number, settled: boolean): void {
    if (!this.controlEl) {
      return;
    }

    const next = knobSnap(value, this.scale);
    const changed = next !== this.current;

    if (changed || settled) {
      this.controlEl.value = String(next);
      this.controlEl.dispatchEvent(new Event(settled ? 'change' : 'input', { bubbles: true }));
    }
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (!this.editable || event.button !== 0 || !this.knobEl) {
      return;
    }

    event.preventDefault();
    knobCapture(this.knobEl, event.pointerId, true);
    this.knobEl.focus();
    this.turning = { y: event.clientY, value: this.current };
    this.el.querySelector('.knob-input')?.classList.add('is-turning');
  };

  private onPointerMove = (event: PointerEvent): void => {
    if (this.turning) {
      this.turnTo(knobDragged(this.turning.value, this.turning.y - event.clientY, this.scale, event.shiftKey), false);
    }
  };

  private onPointerUp = (event: PointerEvent): void => {
    if (!this.turning) {
      return;
    }

    if (this.knobEl) {
      knobCapture(this.knobEl, event.pointerId, false);
    }

    this.turning = null;
    this.el.querySelector('.knob-input')?.classList.remove('is-turning');
    this.turnTo(this.current, true);
  };

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Enter' && this.editable) {
      event.preventDefault();
      this.edit();

      return;
    }

    const value = this.editable ? knobKeyed(this.current, event.key, this.scale) : null;

    if (value !== null) {
      event.preventDefault();
      this.turnTo(value, true);
    }
  };

  // The wheel turns it while it has the focus only: a page scrolled over a
  // row of knobs changes none of them.
  private onWheel = (event: WheelEvent): void => {
    if (!this.editable || document.activeElement !== this.knobEl) {
      return;
    }

    event.preventDefault();
    this.turnTo(this.current + (event.deltaY < 0 ? 1 : -1) * this.scale.step, true);
  };

  // Its caption an entry, holding its value as a number is typed — no
  // grouping, no word after it —, all of it chosen.
  private edit = (): void => {
    if (!this.editable || !this.entryEl || !this.entryEl.hidden) {
      return;
    }

    this.entryEl.value = String(this.current);
    this.entryEl.hidden = false;
    this.el.querySelector('.knob-input')?.classList.add('is-editing');
    this.entryEl.focus();
    this.entryEl.select();
  };

  // The value typed set, on the scale (`keep`), or let be; what is no
  // number lets the value be.
  private closeEntry(keep: boolean): void {
    if (!this.entryEl || this.entryEl.hidden) {
      return;
    }

    const value = keep ? knobParsed(this.entryEl.value, this.scale) : null;
    this.entryEl.hidden = true;
    this.el.querySelector('.knob-input')?.classList.remove('is-editing');

    if (value !== null) {
      this.turnTo(value, true);
    }
  }

  // Enter sets it, Escape lets it be: the focus back on the knob, where it
  // was. Its keys are the entry's, never the knob's.
  private onEntryKeyDown = (event: KeyboardEvent): void => {
    event.stopPropagation();

    if (event.key === 'Enter' || event.key === 'Escape') {
      event.preventDefault();
      this.closeEntry(event.key === 'Enter');
      this.knobEl?.focus();
    }
  };

  private onEntryBlur = (): void => {
    this.closeEntry(true);
  };

  // What is typed is no change of the field's until it is set.
  private keepToItself = (event: Event): void => {
    event.stopPropagation();
  };
}
