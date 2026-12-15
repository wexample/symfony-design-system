<script>
import FormField from '../../_abstract/form-field/form-field.vue';
import { numberFormat, numberStepDigits } from '../../../js/Helper/NumberHelper';

export default {
  extends: FormField,
  template: '#vue-template-wexample-symfony-design-system-bundle-components-form-range-input-range-input',
  emits: ['update:modelValue'],

  props: {
    // A number, or its text as a form holds it (`range_input.schema.json`).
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
    // A word after the value shown — a unit —, never part of what is emitted.
    suffix: {
      type: String,
      default: ''
    }
  },

  computed: {
    currentValue() {
      const value = Number(this.modelValue);

      return this.modelValue === null || this.modelValue === undefined || this.modelValue === '' || Number.isNaN(value) ? this.min : value;
    },

    // The value as it is read, in the page's locale and with the decimals its
    // step asks for.
    displayValue() {
      return numberFormat(this.currentValue, numberStepDigits(this.step));
    },

    valueText() {
      return this.suffix ? `${this.displayValue} ${this.suffix}` : this.displayValue;
    },

    frozenText() {
      return this.valueText;
    }
  },

  methods: {
    onInput(event) {
      this.$emit('update:modelValue', Number(event.target.value));
    }
  }
};
</script>
