<script>
import FormField from '../../_abstract/form-field/form-field.vue';
import { knobDragged, knobKeyed, knobOrigin, knobSnap, knobStyle, knobText } from '../../../js/Helper/KnobHelper';

// The twin of knob-input.html.twig: a number turned on a knob, as a studio's
// console holds its settings — dragged up and down, turned by the arrows,
// the page keys, Home and End, and by the wheel while it has the focus; the
// arc round it lit from its origin to the value. Small: its label a word
// under it, the value said in its place while the knob is turned or pointed
// at, what it is for its tooltip's (`help`). Emits a number on each step; the
// form hears the field as any other's (`form-field:change`): the value is
// held by a hidden control, told each step (`input`) and once the gesture is
// over (`change`).
export default {
  extends: FormField,
  template: '#vue-template-wexample-symfony-design-system-bundle-components-form-knob-input-knob-input',
  emits: ['update:modelValue'],

  props: {
    modelValue: {
      type: [Number, String],
      default: null
    },
    min: {
      type: Number,
      default: 0
    },
    max: {
      type: Number,
      default: 100
    },
    step: {
      type: Number,
      default: 1
    },
    // Where its arc starts and where it rests holding nothing: its least
    // when unset, the middle of the scale for a balance.
    origin: {
      type: Number,
      default: null
    },
    suffix: {
      type: String,
      default: ''
    }
  },

  data() {
    return {
      // The gesture under way: the pointer's height and the value it began on.
      turning: null
    };
  },

  computed: {
    scale() {
      return { min: this.min, max: this.max, step: this.step, origin: this.origin };
    },

    currentValue() {
      const value = Number(this.modelValue);

      return this.modelValue === null || this.modelValue === '' || Number.isNaN(value) ? knobOrigin(this.scale) : knobSnap(value, this.scale);
    },

    valueText() {
      return knobText(this.currentValue, this.scale, this.suffix || null);
    },

    knobStyle() {
      return knobStyle(this.currentValue, this.scale);
    },

    // Its tooltip: what it is for under its name; with nothing to say, its
    // name alone.
    tooltipTitle() {
      return this.help ? this.resolveLabel(this.label) : null;
    },

    tooltipText() {
      return this.help || this.resolveLabel(this.label) || null;
    },

    editable() {
      return !this.disabled && !this.readonly;
    },

    frozenText() {
      return this.valueText;
    }
  },

  methods: {
    // A value set by the person: held, emitted, told to the form through the
    // hidden control — each step, then once settled.
    turnTo(value, settled) {
      const next = knobSnap(value, this.scale);
      const changed = next !== this.currentValue;

      if (changed) {
        this.$emit('update:modelValue', next);
      }

      const control = this.$refs.control;

      if (control && (changed || settled)) {
        control.value = String(next);
        control.dispatchEvent(new Event(settled ? 'change' : 'input', { bubbles: true }));
      }
    },

    onPointerDown(event) {
      if (!this.editable || event.button !== 0) {
        return;
      }

      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      event.currentTarget.focus();
      this.turning = { y: event.clientY, value: this.currentValue };
    },

    onPointerMove(event) {
      if (!this.turning) {
        return;
      }

      this.turnTo(knobDragged(this.turning.value, this.turning.y - event.clientY, this.scale, event.shiftKey), false);
    },

    onPointerUp(event) {
      if (!this.turning) {
        return;
      }

      event.currentTarget.releasePointerCapture?.(event.pointerId);
      this.turning = null;
      this.turnTo(this.currentValue, true);
    },

    onKeyDown(event) {
      if (!this.editable) {
        return;
      }

      const value = knobKeyed(this.currentValue, event.key, this.scale);

      if (value === null) {
        return;
      }

      event.preventDefault();
      this.turnTo(value, true);
    },

    // The wheel turns it while it has the focus only: a page scrolled over a
    // row of knobs changes none of them.
    onWheel(event) {
      if (!this.editable || document.activeElement !== event.currentTarget) {
        return;
      }

      event.preventDefault();
      this.turnTo(this.currentValue + (event.deltaY < 0 ? 1 : -1) * this.step, true);
    }
  }
};
</script>
