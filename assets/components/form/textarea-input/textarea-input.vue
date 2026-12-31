<script>
import FormField from '../../_abstract/form-field/form-field.vue';
import WithCompletionVueMixin from '../../../js/Vue/WithCompletionVueMixin';

export default {
  extends: FormField,
  // Words offered as one types (`completions`).
  mixins: [WithCompletionVueMixin],
  template: '#vue-template-wexample-symfony-design-system-bundle-components-form-textarea-input-textarea-input',
  emits: ['update:modelValue'],

  props: {
    modelValue: {
      type: String,
      default: ''
    },
    rows: {
      type: Number,
      default: 4
    },
    placeholder: {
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
