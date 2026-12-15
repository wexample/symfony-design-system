// A number turned on a knob (components/form/knob-input, both twins): its
// value kept on the scale, how far round the knob stands for it, and the
// arc lit from its origin to it — straight proportions, which the server's
// template computes too, so the two draw the same knob.

// The knob turns three quarters of a circle, from its lowest at the bottom
// left to its highest at the bottom right.
export const KNOB_SWEEP = 270;

export const KNOB_START = -135;

// How far the pointer travels up or down for the whole scale, in pixels;
// held with Shift, ten times as far: a fine setting.
export const KNOB_DRAG_SPAN = 160;

export const KNOB_FINE = 10;

export type KnobScale = { min: number; max: number; step: number; origin?: number | null };

// The digits a step asks for: 0.05 two, 1 none.
function stepDigits(step: number): number {
  const [, decimals = ''] = String(step).split('.');

  return decimals.length;
}

// A value on the scale: by its step from its least, between its bounds, its
// decimals those of the step — never 0.30000000000000004.
export function knobSnap(value: number, { min, max, step }: KnobScale): number {
  if (!Number.isFinite(value)) {
    return min;
  }

  const steps = Math.round((Math.min(Math.max(value, min), max) - min) / step);

  return Number(Math.min(max, min + steps * step).toFixed(stepDigits(step)));
}

// Where the knob rests while it holds nothing, and where its arc starts:
// its origin, its least without one.
export function knobOrigin(scale: KnobScale): number {
  return knobSnap(scale.origin ?? scale.min, scale);
}

// How far along the scale a value stands, from 0 to 1.
export function knobRatio(value: number, { min, max }: KnobScale): number {
  return max > min ? Math.min(Math.max((value - min) / (max - min), 0), 1) : 0;
}

// What the knob is drawn from, as CSS reads it: the pointer's angle, where
// the arc starts and how far round it goes — from the origin to the value,
// whichever way round.
export function knobStyle(value: number, scale: KnobScale): Record<string, string> {
  const at = knobRatio(value, scale);
  const from = knobRatio(knobOrigin(scale), scale);

  return {
    '--knob-angle': `${KNOB_START + KNOB_SWEEP * at}deg`,
    '--knob-arc-start': `${KNOB_START + KNOB_SWEEP * Math.min(at, from)}deg`,
    '--knob-arc-sweep': `${KNOB_SWEEP * Math.abs(at - from)}deg`
  };
}

// Turned by the pointer: from the value the gesture began on, up to turn
// it up, `moved` pixels the way the pointer went up; finer with Shift.
export function knobDragged(start: number, moved: number, scale: KnobScale, fine = false): number {
  const span = KNOB_DRAG_SPAN * (fine ? KNOB_FINE : 1);

  return knobSnap(start + (moved / span) * (scale.max - scale.min), scale);
}

// Turned by a key — a step by an arrow, ten by a page key, the ends by Home
// and End —; null for a key that does not turn it.
export function knobKeyed(value: number, key: string, scale: KnobScale): number | null {
  const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 };

  if (key === 'Home') {
    return scale.min;
  }

  if (key === 'End') {
    return scale.max;
  }

  return key in steps ? knobSnap(value + steps[key] * scale.step, scale) : null;
}

// The value said — on the knob as it turns, to whoever reads it aloud —, in
// the page's locale with the decimals its step asks for, its word after it.
export function knobText(value: number, scale: KnobScale, suffix: string | null = null): string {
  const digits = stepDigits(scale.step);
  const text = value.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });

  return suffix ? `${text} ${suffix}` : text;
}

// A value typed in: its decimal mark a point or a comma, the spaces and the
// word after it let be — "1,5 dB" is 1.5 —, put on the scale; null for what
// is no number, the value then left as it was.
export function knobParsed(text: string, scale: KnobScale): number | null {
  const match = text.replace(/\s/g, '').replace(',', '.').match(/^[-+]?(\d+\.?\d*|\.\d+)/);

  return match ? knobSnap(Number(match[0]), scale) : null;
}

// The pointer kept by the knob through its gesture, or given back: a
// pointer already gone — a gesture played by a script, a finger lifted —
// is none to keep, the knob turned all the same.
export function knobCapture(el: Element, pointerId: number, keep: boolean): void {
  try {
    if (keep) {
      el.setPointerCapture?.(pointerId);
    } else if (el.hasPointerCapture?.(pointerId)) {
      el.releasePointerCapture(pointerId);
    }
  } catch {
    // No such pointer: nothing to keep.
  }
}
