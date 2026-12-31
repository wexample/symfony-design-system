<script>
import FormField from '../../_abstract/form-field/form-field.vue';
import WithCompletionVueMixin from '../../../js/Vue/WithCompletionVueMixin';

export default {
  extends: FormField,
  // Words offered as one types (`completions`).
  mixins: [WithCompletionVueMixin],
  template: '#vue-template-wexample-symfony-design-system-bundle-components-form-text-input-text-input',
  emits: ['update:modelValue'],

  props: {
    modelValue: {
      type: String,
      default: ''
    },
    type: {
      type: String,
      default: 'text'
    },
    placeholder: {
      type: String,
      default: ''
    },
    // A fixed word beside the value — a unit, a currency — shown in the
    // field's frame, read with the field, never part of what is emitted.
    prefix: {
      type: String,
      default: ''
    },
    suffix: {
      type: String,
      default: ''
    }
  },

  // The value held here too: what is typed stays where no parent binds it.
  data() {
    return {
      current: this.modelValue
    };
  },

  watch: {
    modelValue(value) {
      this.current = value;
    }
  },

  computed: {
    hasAddon() {
      return Boolean(this.prefix || this.suffix);
    },

    addonDescribedBy() {
      const ids = [
        this.prefix ? `${this.resolvedId}-prefix` : null,
        this.suffix ? `${this.resolvedId}-suffix` : null
      ].filter(Boolean);

      return ids.length ? ids.join(' ') : null;
    },

    // What a kind of field adds to its input — a number its bounds.
    inputAttrs() {
      return {};
    }
  },

  methods: {
    onInput(event) {
      this.current = event?.target?.value ?? '';
      this.$emit('update:modelValue', this.current);
      this.readCompletion();
    },

    applyCompletion(text) {
      this.current = text;
      this.$emit('update:modelValue', text);
    }
  }
};
</script>
