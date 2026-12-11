<script>
import { fieldExpressionMatches } from '../../../../js/Helper/FieldExpressionHelper';
import { fieldExtensionHost } from '../../../../js/Helper/FieldExtensionHostHelper';

const DOMAIN = 'WexampleSymfonyDesignSystemBundle.common.system::frontend.field_expression.';

// The `expression` extension of a field (FieldExtensionsHelper): an
// expression in place of the value — a template computing it on each run.
// A strip under the field switches it to an editor of `language` and back;
// it starts as an expression when the value matches `pattern`. While on, the
// field's control steps aside (the base is told, `control`) and the editor
// holds the value — the editor the form hands over for code when it has one
// (`fieldComponents.code`), a plain text area otherwise. The value kept
// before switching is given back when switching back. The field is reached
// as the vue field's value (`modelValue`) or as the field of the page it
// stands in (`target`, drawn by the server — FieldExtensionHostHelper): there,
// the field sets its control aside while the editor, named as it, is what
// the form posts.
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-form-extension-expression-expression',

  inject: {
    dynamicFormContext: { default: null }
  },

  emits: ['update:modelValue', 'control'],

  props: {
    language: {
      type: String,
      default: null
    },
    pattern: {
      type: String,
      default: null
    },
    rows: {
      type: Number,
      default: 2
    },
    modelValue: {
      type: [String, Number, Boolean],
      default: null
    },
    target: {
      type: String,
      default: null
    }
  },

  data() {
    return {
      on: false,
      // The value held before the expression, given back once it is left.
      kept: null,
      // What the editor holds while on; the page's field value otherwise.
      held: '',
      // The name the page's field posts under, the editor's while it is on.
      targetName: null
    };
  },

  computed: {
    // The editor the form hands over for code, when it has one.
    editor() {
      return this.dynamicFormContext?.components?.code?.component ?? null;
    }
  },

  watch: {
    modelValue(value) {
      if (!this.target && !this.on) {
        this.held = String(value ?? '');
      }
    }
  },

  created() {
    // Not reactive: the page's field it stands in, and the way to stop
    // waiting for it.
    this.host = null;
    this.stopHost = null;
  },

  mounted() {
    if (this.target) {
      // The page's field: what it holds is what decides how it starts.
      this.stopHost = fieldExtensionHost(this.$el, (field) => {
        this.host = field;
        this.targetName = field.fieldName || null;
        this.start();
      });

      return;
    }

    this.start();
  },

  beforeUnmount() {
    this.stopHost?.();
    this.host?.setControlAside(false);
  },

  methods: {
    t(key) {
      return this.trans(`${DOMAIN}${key}`);
    },

    // As an expression when what the field holds is one.
    start() {
      this.held = this.read();

      if (fieldExpressionMatches(this.pattern, this.held)) {
        this.switchOn(false);
      }
    },

    read() {
      return String((this.target ? this.host?.fieldValue : this.modelValue) ?? '');
    },

    write(content) {
      this.held = content;

      if (!this.target) {
        this.$emit('update:modelValue', content);

        return;
      }

      this.host?.writeFieldValue(content);
    },

    switchOn(keep = true) {
      if (keep) {
        this.kept = this.read();
      }

      this.on = true;
      this.held = this.read();
      this.host?.setControlAside(true);
      this.$emit('control', true);
    },

    switchOff() {
      this.on = false;
      this.host?.setControlAside(false);
      this.$emit('control', false);
      this.write(this.kept ?? '');
      this.kept = null;
    },

    toggle() {
      this.on ? this.switchOff() : this.switchOn();
    },

    onEditorInput(value) {
      const content = typeof value === 'string' ? value : (value?.target?.value ?? '');
      this.held = content;

      if (!this.target) {
        this.$emit('update:modelValue', content);
      }
    }
  }
};
</script>
