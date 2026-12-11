<script>
import { FORM_DEFINITION_ID_PLACEHOLDER } from '../../../../js/Helper/FormDefinitionHelper';
import { loadIntoTarget } from '../../../../js/Helper/TargetHelper';
import { fieldExtensionHost } from '../../../../js/Helper/FieldExtensionHostHelper';

const DOMAIN = 'WexampleSymfonyDesignSystemBundle.common.system::frontend.field_open.';

// Where the value goes in the address.
export const FIELD_OPEN_VALUE_PLACEHOLDER = '__value__';

export const FIELD_OPEN_TARGET_TAB = 'tab';

// The `open` extension of a field (FieldExtensionsHelper): what the value
// designates — a record, a page — opened from the field, at `url`, the value
// where it says `__value__`, the record's id where it says `__id__`, in a new
// tab, a modal or a panel (`in` — `target` is what every extension is given
// of the page's field). A button at the end of the field's
// frame, glued to it, pressed only while the field holds a value. The field
// is read as the vue field's value (`modelValue`), or — drawn by the server
// in a field of the page (`target`) — as the value that field gives it and
// tells it of as it changes (FieldExtensionHostHelper). Either way the
// field's base draws it where it stands: at the end of the control's line.
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-form-extension-open-open',

  inject: {
    dynamicFormContext: { default: null }
  },

  props: {
    url: {
      type: String,
      required: true
    },
    // Where it opens: `tab`, `modal` or `panel`.
    in: {
      type: String,
      default: FIELD_OPEN_TARGET_TAB
    },
    label: {
      type: String,
      default: null
    },
    modelValue: {
      type: [String, Number],
      default: null
    },
    // Said when the field is the page's, drawn by the server: its control's id.
    target: {
      type: String,
      default: null
    }
  },

  data() {
    return {
      // The page's field value, followed (twig theme).
      held: ''
    };
  },

  computed: {
    value() {
      const value = this.target ? this.held : this.modelValue;

      return value === null || value === undefined ? '' : String(value);
    },

    // The address, the value and the record put in; none while either is missing.
    href() {
      if (!this.value) {
        return null;
      }

      let href = this.url.replaceAll(FIELD_OPEN_VALUE_PLACEHOLDER, encodeURIComponent(this.value));

      if (href.includes(FORM_DEFINITION_ID_PLACEHOLDER)) {
        const id = this.dynamicFormContext?.id ?? null;

        if (!id) {
          return null;
        }

        href = href.replaceAll(FORM_DEFINITION_ID_PLACEHOLDER, id);
      }

      return href;
    },

    resolvedLabel() {
      return this.label || this.trans(`${DOMAIN}label`);
    }
  },

  created() {
    // Not reactive: the ways to stop waiting for the page's field, and
    // following it.
    this.stopHost = null;
    this.stopFollowing = null;
  },

  mounted() {
    if (!this.target) {
      return;
    }

    // The page's field it stands in: its value now, then as it changes.
    this.stopHost = fieldExtensionHost(this.$el, (field) => {
      this.held = field.fieldValue;
      this.stopFollowing = field.onFieldChange((value) => { this.held = value; });
    });
  },

  beforeUnmount() {
    this.stopHost?.();
    this.stopFollowing?.();
  },

  methods: {
    t(key) {
      return this.trans(`${DOMAIN}${key}`);
    },

    open() {
      if (!this.href) {
        return;
      }

      if (this.in === FIELD_OPEN_TARGET_TAB) {
        window.open(this.href, '_blank', 'noopener');

        return;
      }

      loadIntoTarget(this.app, this.in, this.href);
    }
  }
};
</script>
