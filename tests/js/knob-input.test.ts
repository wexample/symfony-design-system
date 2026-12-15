// A number turned on a knob: kept on its scale, drawn from three angles —
// straight proportions the server's template computes too —, turned by the
// pointer, the keys and the wheel; the vue twin emitting each step and
// telling the form through its hidden control.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { vueInstance } from './vue-instance.ts';

register('./hooks.mjs', import.meta.url);

const { knobSnap, knobOrigin, knobStyle, knobDragged, knobKeyed, knobText } = await import('../../assets/js/Helper/KnobHelper.ts');
const FormField = (await import('../../assets/components/_abstract/form-field/form-field.vue?script')).default;
const KnobInput = (await import('../../assets/components/form/knob-input/knob-input.vue?script')).default;

const volume = { min: 0, max: 100, step: 1 };
const balance = { min: -100, max: 100, step: 1, origin: 0 };
const gain = { min: 0, max: 2, step: 0.05 };

test('a value is kept on its scale, by its step, its decimals the step\'s', () => {
  assert.equal(knobSnap(42.4, volume), 42);
  assert.equal(knobSnap(-5, volume), 0);
  assert.equal(knobSnap(120, volume), 100);
  assert.equal(knobSnap(0.3, gain), 0.3);
  assert.equal(knobSnap(0.1 + 0.2, gain), 0.3);
  assert.equal(knobSnap(Number.NaN, volume), 0);
});

test('a knob rests at its origin, its least without one', () => {
  assert.equal(knobOrigin(volume), 0);
  assert.equal(knobOrigin(balance), 0);
});

test('the arc runs from the origin to the value, whichever way round', () => {
  // From its least: lit from the bottom left to the value.
  assert.deepEqual(knobStyle(50, volume), { '--knob-angle': '0deg', '--knob-arc-start': '-135deg', '--knob-arc-sweep': '135deg' });
  assert.deepEqual(knobStyle(0, volume), { '--knob-angle': '-135deg', '--knob-arc-start': '-135deg', '--knob-arc-sweep': '0deg' });
  // A balance: from the top, to the right or to the left.
  assert.deepEqual(knobStyle(50, balance), { '--knob-angle': '67.5deg', '--knob-arc-start': '0deg', '--knob-arc-sweep': '67.5deg' });
  assert.deepEqual(knobStyle(-100, balance), { '--knob-angle': '-135deg', '--knob-arc-start': '-135deg', '--knob-arc-sweep': '135deg' });
  assert.deepEqual(knobStyle(0, balance)['--knob-arc-sweep'], '0deg');
});

test('dragged up it turns up, a finer setting with Shift, never past its ends', () => {
  assert.equal(knobDragged(50, 80, volume), 100);
  assert.equal(knobDragged(50, -40, volume), 25);
  assert.equal(knobDragged(50, 80, volume, true), 55);
  assert.equal(knobDragged(90, 500, volume), 100);
  assert.equal(knobDragged(0, 16, balance), 20);
});

test('turned by the keys: a step, ten, its ends; another key turns nothing', () => {
  assert.equal(knobKeyed(50, 'ArrowUp', volume), 51);
  assert.equal(knobKeyed(50, 'ArrowLeft', volume), 49);
  assert.equal(knobKeyed(50, 'PageDown', volume), 40);
  assert.equal(knobKeyed(50, 'Home', volume), 0);
  assert.equal(knobKeyed(50, 'End', volume), 100);
  assert.equal(knobKeyed(100, 'ArrowUp', volume), 100);
  assert.equal(knobKeyed(1, 'ArrowUp', gain), 1.05);
  assert.equal(knobKeyed(50, 'a', volume), null);
});

test('the value said with the decimals its step asks for and its word', () => {
  assert.equal(knobText(1, gain), (1).toLocaleString(undefined, { minimumFractionDigits: 2 }));
  assert.match(knobText(30, volume, '%'), /^30 %$/);
});

test('the vue twin emits each step and tells its form through its hidden control', () => {
  const control = { value: '', events: [] as string[], dispatchEvent(event) { this.events.push(event.type); } };
  const { vm, emitted } = vueInstance(KnobInput, { modelValue: '50', name: 'mix[volume]', label: 'Vol' }, [FormField]);
  vm.$refs = { control };
  vm.resolveLabel = (label) => label;

  assert.equal(vm.currentValue, 50);

  const knob = { focus() {}, setPointerCapture() {}, releasePointerCapture() {} };
  vm.onPointerDown({ button: 0, clientY: 200, pointerId: 1, preventDefault() {}, currentTarget: knob });
  vm.onPointerMove({ clientY: 184, shiftKey: false });
  assert.deepEqual(emitted.at(-1), ['update:modelValue', 60]);
  assert.deepEqual([control.value, control.events.at(-1)], ['60', 'input']);

  vm.modelValue = 60;
  vm.onPointerUp({ pointerId: 1, currentTarget: knob });
  // Settled: told once more, as a change.
  assert.equal(control.events.at(-1), 'change');

  vm.onKeyDown({ key: 'Home', preventDefault() {} });
  assert.deepEqual(emitted.at(-1), ['update:modelValue', 0]);
});

test('its tooltip says what it is for under its name; with nothing to say, its name', () => {
  const { vm } = vueInstance(KnobInput, { label: 'Vol', help: 'How loud the track plays.' }, [FormField]);
  vm.resolveLabel = (label) => label;
  assert.deepEqual([vm.tooltipTitle, vm.tooltipText], ['Vol', 'How loud the track plays.']);

  const { vm: plain } = vueInstance(KnobInput, { label: 'Vol' }, [FormField]);
  plain.resolveLabel = (label) => label;
  assert.deepEqual([plain.tooltipTitle, plain.tooltipText], [null, 'Vol']);
});
