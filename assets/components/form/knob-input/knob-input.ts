import Field from '../../../js/Class/Field';
import { knobDragged, knobKeyed, knobOrigin, knobSnap, knobStyle, knobText, type KnobScale } from '../../../js/Helper/KnobHelper';

// The server field: the knob turned — dragged up and down, by the arrows, the
// page keys, Home and End, by the wheel while it has the focus —, the value
// held by its hidden control, told each step (`input`) and once the gesture
// is over (`change`), as the vue twin tells it. A value written into the
// control from elsewhere — an agent — is drawn as it comes.
export default class extends Field {
  private knobEl?: HTMLElement;
  private controlEl?: HTMLInputElement;
  private valueEl?: HTMLElement;
  private scale: KnobScale = { min: 0, max: 100, step: 1 };
  private suffix: string | null = null;
  private turning: { y: number; value: number } | null = null;

  protected async activateListeners(): Promise<void> {
    await super.activateListeners();

    this.knobEl = this.el.querySelector('.knob-input--knob') as HTMLElement;
    this.controlEl = this.el.querySelector('input[type="hidden"]') as HTMLInputElement;
    this.valueEl = this.el.querySelector('.knob-input--value') as HTMLElement;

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
    this.knobEl.setPointerCapture?.(event.pointerId);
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

    this.knobEl?.releasePointerCapture?.(event.pointerId);
    this.turning = null;
    this.el.querySelector('.knob-input')?.classList.remove('is-turning');
    this.turnTo(this.current, true);
  };

  private onKeyDown = (event: KeyboardEvent): void => {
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
}
