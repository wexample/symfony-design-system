<script>
import { formDefinitionField, formDefinitionFullName, submitFormDefinition } from '../../../js/Helper/FormDefinitionHelper';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

// Where its own words are.
const DOMAIN = 'WexampleSymfonyDesignSystemBundle.common.system::frontend.inline_edit.';

// One field of a form of the application edited in place: what it shows —
// its default slot, a select, a value — and a pencil in the frame; pressed,
// the frame holds the field instead, its value written in, saved by Enter or
// ✓, let go by Escape or ✕. Sent as the drawn form would be — the fields of
// `form` (`form_definition()`), the one edited holding what was typed — to the
// form's processor, which validates, saves and says so; what it refuses is
// said under the frame, the field kept open. What no form of the application
// saves — a record another server keeps — is saved by the page's own `saver`.
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-form-inline-edit-inline-edit',

  emits: ['saved', 'update:editing'],

  props: {
    // What `form_definition(form)` hands over. Neither it nor `saver`: the frame
    // and what it shows, no pencil — a reader who may not change the value.
    form: {
      type: Object,
      default: null
    },
    // Saves the value it is given instead of a form: settled once it is in,
    // thrown with the reason to say when it is refused.
    saver: {
      type: Function,
      default: null
    },
    // Not saved empty, as a form says it of its own field.
    required: {
      type: Boolean,
      default: false
    },
    // The most letters it takes, on the same terms.
    maxLength: {
      type: Number,
      default: null
    },
    // The field edited, by its name in the form.
    field: {
      type: String,
      required: true
    },
    // The entity sent, put where the form's address holds the placeholder
    // (`form_definition(form, { id_placeholder: '__id__' })`).
    id: {
      type: String,
      default: null
    },
    // What the field starts from: the value shown — the step chosen in a
    // select —, the form's own value else.
    value: {
      type: String,
      default: null
    },
    // What names the field, for whoever cannot see what it edits.
    label: {
      type: String,
      default: null
    },
    // The pencil in the frame; off, the editing is opened from outside
    // (`edit()`).
    pencil: {
      type: Boolean,
      default: true
    },
    // Read as the text it is — a title in a header —, no frame round it, the
    // pencil shown under the pointer; the frame only while it is edited.
    bare: {
      type: Boolean,
      default: false
    }
  },

  data() {
    return {
      editing: false,
      draft: '',
      isSaving: false,
      errors: [],
      // What was saved last, shown when the page gives no value of its own.
      savedValue: null
    };
  },

  computed: {
    canEdit() {
      return Boolean(this.form || this.saver);
    },

    isRequired() {
      return this.required || Boolean(this.fieldProps?.required);
    },

    fieldProps() {
      return this.form ? formDefinitionField(this.form, this.field) : null;
    },

    // The field's name as it is sent, under the form's.
    fieldName() {
      return this.form ? formDefinitionFullName(this.form, this.field) : null;
    },

    startValue() {
      return this.value ?? this.savedValue ?? this.fieldProps?.value ?? '';
    },

    editLabel() {
      return this.label ? `${this.trans(`${DOMAIN}edit`)} · ${this.label}` : this.trans(`${DOMAIN}edit`);
    },

    saveLabel() {
      return this.trans(`${DOMAIN}save`);
    },

    cancelLabel() {
      return this.trans(`${DOMAIN}cancel`);
    },

    canSave() {
      return !this.isSaving && (!this.isRequired || this.draft.trim() !== '');
    },

    iconHtml() {
      return {
        edit: this.renderIcon('ph:bold/pencil-simple'),
        save: this.renderIcon('ph:bold/check'),
        cancel: this.renderIcon('ph:bold/x')
      };
    }
  },

  methods: {
    edit() {
      this.draft = String(this.startValue ?? '');
      this.errors = [];
      this.editing = true;
      this.$emit('update:editing', true);
      this.$nextTick(() => {
        this.$refs.input?.focus();
        this.$refs.input?.select();
      });
    },

    cancel() {
      this.editing = false;
      this.errors = [];
      this.$emit('update:editing', false);
    },

    async save() {
      if (!this.canSave) {
        return;
      }

      this.isSaving = true;
      this.errors = [];

      try {
        const answer = await this.send(this.draft.trim());

        if (!answer.ok) {
          this.errors = [...(answer.errors.fields[this.field] ?? []), ...answer.errors.form];

          return;
        }

        const value = this.draft.trim();
        this.savedValue = value;
        this.editing = false;
        this.$emit('update:editing', false);
        this.$emit('saved', { value, id: this.id, payload: answer.payload });
      } finally {
        this.isSaving = false;
      }
    },

    async send(value) {
      const failedMessage = this.trans(`${DOMAIN}failed`);

      if (!this.saver) {
        return submitFormDefinition(this.app, this.form, {
          id: this.id,
          values: { [this.field]: value },
          failedMessage
        });
      }

      try {
        return { ok: true, payload: await this.saver(value) };
      } catch (error) {
        return { ok: false, errors: { fields: {}, form: [error.message || failedMessage] } };
      }
    },

    onKeydown(event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        this.save();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        this.cancel();
      }
    },

    // What an agent reads and does (`inline-edit.ai.yml`): the value shown,
    // changed and saved as the reader changes it.
    getAgentLabel() {
      return this.label ?? this.fieldProps?.label ?? this.field;
    },

    getAgentState() {
      return {
        field: this.field,
        value: String(this.startValue ?? ''),
        editable: this.canEdit,
        ...(this.editing ? { editing: true } : {}),
        ...(this.isSaving ? { saving: true } : {}),
        ...(this.errors.length ? { errors: this.errors } : {})
      };
    },

    // The hand goes to its pencil, or to the frame it writes in.
    getAgentActionElement(action) {
      return action === 'set' ? this.$refs.pencil ?? this.$refs.frame ?? null : null;
    },

    getAgentActions() {
      return {
        get: () => ({ value: String(this.startValue ?? '') }),
        set: async ({ value }) => {
          if (!this.canEdit) {
            throw new AgentToolError('not_editable');
          }

          if (!this.editing) {
            this.edit();
            await this.$nextTick();
          }

          this.draft = String(value ?? '');

          if (!this.canSave) {
            return { field: this.field, saved: false, errors: [this.trans(`${DOMAIN}failed`)] };
          }

          await this.save();

          return {
            field: this.field,
            saved: !this.editing && !this.errors.length,
            value: String(this.startValue ?? ''),
            ...(this.errors.length ? { errors: this.errors } : {})
          };
        }
      };
    },

    renderIcon(name) {
      return this.app.getServiceOrFail('icon').icon(name);
    }
  }
};
</script>
