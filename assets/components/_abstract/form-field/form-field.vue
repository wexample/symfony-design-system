<script>
import { agentFieldState, agentFieldValue, agentFieldWritten } from '../../../js/Helper/AgentFieldHelper';
import {
  assistanceWriteText,
} from '@wexample/js-api/Helper/Assistance';
import { fieldExtensionsList } from '../../../js/Helper/FieldExtensionsHelper';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';
import { formFieldChangeTell, formFieldChangeWatch } from '@wexample/symfony-loader/js/Helper/FormFieldChangeHelper';

export default {
  inject: {
    formController: { default: null }
  },

  // Nothing registered by name: the extensions are drawn by their component
  // (FIELD_EXTENSIONS), so the registry's are met by every field, and an
  // application's too.

  props: {
    // What is attached to the field whatever its kind, by name
    // (`field_base.schema.json`, FieldExtensionsHelper): drawn here around
    // the control, the field knowing nothing of it.
    extensions: {
      type: Object,
      default: () => ({})
    },
    name: {
      type: String,
      default: ''
    },
    id: {
      type: String,
      default: ''
    },
    label: {
      type: String,
      default: ''
    },
    errors: {
      type: Array,
      default: () => []
    },
    errorTranslationPrefix: {
      type: String,
      default: ''
    },
    required: {
      type: Boolean,
      default: false
    },
    disabled: {
      type: Boolean,
      default: false
    },
    // A value someone may read and not change: settled, where `disabled` says
    // unavailable. The field stays focusable, legible and selectable, and
    // carries no `required` nobody could satisfy. It guards nothing — the
    // server refuses what is posted for it.
    readonly: {
      type: Boolean,
      default: false
    },
    autocomplete: {
      type: String,
      default: ''
    },
    help: {
      type: String,
      default: ''
    },
    translate: {
      type: Boolean,
      default: true
    }
  },

  data() {
    return {
      // An extension standing in for the control — an expression's editor.
      controlReplaced: false,
      controllerDisabled: false,
      controllerErrors: [],
      // Whether something other than the person is holding the field. Always
      // temporary: a field left assisted is a field nobody can use.
      isAssisted: false,
      assistanceAbort: null,
    };
  },

  computed: {
    fieldExtensions() {
      return fieldExtensionsList(this.extensions);
    },

    extensionsAbove() {
      return this.fieldExtensions.filter((extension) => extension.slot === 'header');
    },

    extensionsBelow() {
      return this.fieldExtensions.filter((extension) => extension.slot === 'footer');
    },

    extensionsEnd() {
      return this.fieldExtensions.filter((extension) => extension.slot === 'end');
    },

    isDisabled() {
      return this.disabled || this.controllerDisabled;
    },

    resolvedErrors() {
      const propErrors = Array.isArray(this.errors) ? this.errors : [];
      const ctrlErrors = Array.isArray(this.controllerErrors) ? this.controllerErrors : [];
      return [...propErrors, ...ctrlErrors];
    },

    hasErrors() {
      return this.resolvedErrors.length > 0;
    },

    hasLabel() {
      return Boolean(this.label);
    },

    hasErrorTranslationPrefix() {
      return Boolean(this.errorTranslationPrefix);
    },

    resolvedId() {
      return this.id || this.name || null;
    },

    // What the field says once frozen, for a control HTML cannot make
    // readonly — a select, radios, a switch, a file: their value in a readonly
    // text field holding no name, so nothing of it is submitted. Null for a
    // control that takes `readonly` itself.
    frozenText() {
      return null;
    },

    isFrozenText() {
      return this.readonly && this.frozenText !== null;
    },

    isRequired() {
      return this.required && !this.readonly;
    }
  },

  mounted() {
    if (this.formController && this.name) {
      // Held in a variable: inside the object below `this` is the proxy, not the
      // component it stands for.
      const field = this;

      this._fieldProxy = {
        fieldName: this.name,
        disable: () => { this.controllerDisabled = true; },
        enable: () => { this.controllerDisabled = false; },
        setErrors: (errors) => { this.controllerErrors = [...errors]; },
        clearErrors: () => { this.controllerErrors = []; },
        get isAssisted() { return field.isAssisted; },
        assistanceActivate: () => this.assistanceActivate(),
        assistanceDeactivate: () => this.assistanceDeactivate(),
        setValueAssisted: (value, options) => this.setValueAssisted(value, options),
      };
      this.formController.registerField(this._fieldProxy);
    }

    // Each change of its controls told to its form (`form-field:change`), as
    // a field drawn by the server tells it: what another field of the form,
    // or what holds the form, listens for.
    if (this.$el?.addEventListener) {
      this._stopChangeWatch = formFieldChangeWatch(this.$el, () => this.name);
    }
  },

  beforeUnmount() {
    this._stopChangeWatch?.();
    this._stopChangeWatch = null;

    if (this._fieldProxy) {
      this.formController?.unregisterField(this._fieldProxy);
      this._fieldProxy = null;
    }
  },

  methods: {
    // A change the field made of itself, in answer to another's: told as
    // such (`reaction`), so no field answers it in turn.
    tellFieldReaction(value, change = {}) {
      if (this.name && this.$el) {
        formFieldChangeTell(this.$el, { name: this.name, value: String(value ?? ''), settled: true, ...change, reaction: true });
      }
    },

    // Hands the field over. The group goes inert rather than each control being
    // locked one by one: what is being written is not to be argued with.
    assistanceActivate() {
      this.isAssisted = true;
    },

    assistanceDeactivate() {
      // Whatever was still being written lands on its value at once.
      this.assistanceAbort?.abort();
      this.assistanceAbort = null;
      this.isAssisted = false;
    },

    async setValueAssisted(value, options = {}) {
      this.assistanceActivate();

      const controller = new AbortController();
      this.assistanceAbort = controller;

      try {
        await this.writeValueAssisted(value, { ...options, signal: controller.signal });
      } finally {
        this.assistanceDeactivate();
      }
    },

    /**
     * How this field spells a value out. A value that is written is spelled
     * character by character; a field whose value is not a word — a switch, a
     * set of radios — overrides this and says so its own way.
     */
    async writeValueAssisted(value, options) {
      await assistanceWriteText(
        (written) => this.$emit('update:modelValue', written),
        String(value ?? ''),
        options
      );
    },

    resolveLabel(label) {
      if (!label) {
        return '';
      }

      return this.translate ? this.trans(label) : label;
    },

    // What the field is called, as the reader sees it — its label, or what
    // its control is told to say of itself (`aria-label` handed through, its
    // placeholder) —, as the twig field says it (js/Class/Field).
    getAgentLabel() {
      return this.resolveLabel(this.label)
        || this.$attrs?.['aria-label']
        || this.placeholder
        || undefined;
    },

    // What an agent reads of the field: its name, what it holds, whether it
    // is wanted, and what the form said of its last value — as the twig
    // field says it. A kind of field adds its own: the choices of a select.
    getAgentState() {
      return agentFieldState(this.agentFieldFacts());
    },

    // What the field is, as an agent reads it — the same facts the server's
    // drawing gives (AgentFieldHelper).
    agentFieldFacts() {
      return {
        name: this.name,
        value: this.modelValue ?? '',
        required: Boolean(this.required),
        disabled: Boolean(this.disabled || this.readonly),
        errors: (this.errors ?? []).map((error) => String(error?.message ?? error)),
        secret: this.isAgentSecret()
      };
    },

    // A password: never told to an agent.
    isAgentSecret() {
      return this.type === 'password';
    },

    // What the field holds once written — and, in a form, that nothing is
    // saved until the form is sent.
    agentValueState() {
      return agentFieldWritten(this.modelValue ?? '', this.$el instanceof Element && Boolean(this.$el.closest('form')), this.isAgentSecret());
    },

    // What an agent does to the field (its `.ai.yml`), as the twig field's
    // script does it (js/Class/Field): read, set as a person would, emptied.
    getAgentActions() {
      return {
        get: () => agentFieldValue(this.modelValue ?? '', this.isAgentSecret()),
        set: async ({ value }) => {
          if (value === undefined) {
            throw new AgentToolError('value_required');
          }

          await this.setValueAssisted(value);

          return this.agentValueState();
        },
        clear: async () => {
          await this.setValueAssisted('');

          return this.agentValueState();
        }
      };
    }
  }
};
</script>
