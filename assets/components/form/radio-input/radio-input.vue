<script>
import FormField from '../../_abstract/form-field/form-field.vue';
import {
  agentFieldChoiceFind,
  agentFieldChoicesAnswer,
  agentFieldChoicesSearch,
  agentFieldQueries,
  agentFieldSelectState
} from '../../../js/Helper/AgentFieldHelper';

export default {
  extends: FormField,
  template: '#vue-template-wexample-symfony-design-system-bundle-components-form-radio-input-radio-input',
  emits: ['update:modelValue'],

  props: {
    modelValue: {
      type: String,
      default: ''
    },
    options: {
      type: Array,
      default: () => []
    },
    // The same options under the norm's name (`radio_input.schema.json`), as
    // the twig twin and a page's `vue()` hand them: either says them.
    choices: {
      type: Array,
      default: () => []
    },
    // The options as a strip of segments, for a few short ones.
    segmented: {
      type: Boolean,
      default: false
    }
  },

  computed: {
    resolvedOptions() {
      return this.options.length ? this.options : this.choices;
    },

    frozenText() {
      const option = this.resolvedOptions.find((entry) => this.resolveOptionValue(entry) === this.modelValue);

      return option ? this.resolveOptionLabel(option) : '';
    }
  },

  methods: {
    onChange(value) {
      this.$emit('update:modelValue', value);
    },

    resolveOptionLabel(option) {
      const label = option?.label ?? '';
      return this.resolveLabel(label);
    },

    resolveOptionValue(option) {
      const value = option?.value;
      return value === undefined || value === null ? '' : String(value);
    },

    resolveOptionId(index) {
      return (this.resolvedId || 'radio') + '_' + index;
    },

    // What an agent reads and does (`radio-input.ai.yml`): a select's, the
    // choices all shown — as the server's radios say them (AgentFieldHelper).
    agentFieldChoices() {
      return this.resolvedOptions.map((option) => ({ value: this.resolveOptionValue(option), label: String(this.resolveOptionLabel(option)) }));
    },

    getAgentState() {
      return agentFieldSelectState(this.agentFieldFacts(), this.agentFieldChoices());
    },

    getAgentActions() {
      const choose = async ({ value, option }) => {
        const choice = agentFieldChoiceFind(this.agentFieldChoices(), option ?? value);

        this.$emit('update:modelValue', choice.value);

        return { ...this.agentValueState(), value: choice.value, label: choice.label };
      };

      return {
        ...FormField.methods.getAgentActions.call(this),
        get: () => ({ value: this.modelValue ?? '', label: this.frozenText }),
        choices: async (args) => agentFieldChoicesAnswer(await agentFieldChoicesSearch({ own: this.agentFieldChoices() }, agentFieldQueries(args))),
        set: choose,
        choose
      };
    }
  }
};
</script>
