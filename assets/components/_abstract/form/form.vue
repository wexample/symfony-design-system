<script>
import AbstractFormMixin from "@wexample/js-api/Vue/AbstractFormMixin";
import LocaleService from '@wexample/symfony-loader/js/Services/LocaleService';
import { formDefinitionAction, formDefinitionData, notifyFormDefinition } from '../../../js/Helper/FormDefinitionHelper';
import AdaptiveService from '@wexample/symfony-loader/js/Services/AdaptiveService';
import { agentFormErrors, agentFormFill, agentFormOutcome, agentFormState } from '@wexample/symfony-loader/js/Helper/AgentFormHelper';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

// The kinds of components a form fills: its fields, whatever draws them.
const AGENT_FIELD_TYPE = /-field$|^choice-list$/;

// A form of the design system: the mixin's fields, errors and submit, and
// where it is sent —
// - through the api client by default, which prefixes its address with the
//   api's;
// - to a page's own route as it stands (`submitThroughApi: false`);
// - to a form of the server (`formDefinition`, as `form_definition()` hands one, the
//   json-schema norm's `form.json`): sent as the drawn form would be, to its
//   processor, which answers as the norm says (`form_submit_response.json`),
//   the fields' errors under their full names — the names the fields were
//   registered under — in the page's words.
// The switch and the answer's reading belong to the mixin and move there
// with js-api's next release.
export default {
  mixins: [AbstractFormMixin],

  data() {
    return {
      submitThroughApi: true,
      formDefinition: null,
      // The entity a form of the server is sent for, put where its address
      // holds the placeholder (`form_definition(form, { id_placeholder })`).
      formDefinitionId: null,
      // Changed and not sent, as an agent is told: nothing written is saved
      // until the form is.
      agentUnsaved: false
    };
  },

  mounted() {
    this.onAgentWritten = () => {
      this.agentUnsaved = true;
    };
    this.$el?.addEventListener?.('input', this.onAgentWritten);
    this.$el?.addEventListener?.('change', this.onAgentWritten);
  },

  beforeUnmount() {
    this.$el?.removeEventListener?.('input', this.onAgentWritten);
    this.$el?.removeEventListener?.('change', this.onAgentWritten);
  },

  methods: {
    async requestApiSubmit(options) {
      if (this.formDefinition) {
        return this.app.getServiceOrFail(AdaptiveService).requestData(formDefinitionAction(this.formDefinition, this.formDefinitionId), {
          method: this.formDefinition.method ?? 'POST',
          body: formDefinitionData(this.formDefinition, options.payload ?? {})
        });
      }

      if (this.submitThroughApi) {
        return AbstractFormMixin.methods.requestApiSubmit.call(this, options);
      }

      const { endpoint, method = 'POST', payload = {} } = options;
      const resolvedMethod = String(method || 'POST').toUpperCase();
      const init = { method: resolvedMethod, headers: { 'Content-Type': 'application/json' } };

      if (resolvedMethod !== 'GET' && payload != null) {
        init.body = JSON.stringify(payload);
      }

      const response = await fetch(endpoint, init);

      return response.json();
    },

    // A form of the server refusing what was sent.
    responseHasValidationError(response) {
      if (response && typeof response === 'object' && response.ok === false && response.form?.errors) {
        return true;
      }

      return AbstractFormMixin.methods.responseHasValidationError.call(this, response);
    },

    applyApiValidationFromResponse(response) {
      const errors = response?.form?.errors;

      if (!errors) {
        AbstractFormMixin.methods.applyApiValidationFromResponse.call(this, response);

        return;
      }

      const locale = this.app.getServiceOrFail(LocaleService);
      const translate = (messages = []) => messages.map((message) => locale.trans(message, {}, response.translations ?? {}));

      this.setFormErrors({
        formErrors: translate(errors.form ?? []),
        fieldErrors: Object.fromEntries(Object.entries(errors.fields ?? {}).map(([name, messages]) => [name, translate(messages)]))
      });
    },

    // What a form of the server said once taken, told.
    onApiSubmitSuccess(response) {
      this.agentUnsaved = false;

      if (this.formDefinition) {
        notifyFormDefinition(this.app, response);
      }
    },

    // What an agent reads and does (`components/form.ai.yml`, the loader's):
    // the form as the server's form says it (AgentFormHelper) — its fields
    // the components standing in it, each written by its own contract.
    agentFormName() {
      return this.formDefinition?.name ?? this.form?.name ?? this.id ?? '';
    },

    agentFields() {
      const page = this.app.services.agentTools?.page();
      const me = page?.all().find((component) => component.el === this.$el && page.statusOf(component)?.type === 'form');

      if (!page || !me) {
        return [];
      }

      return page.all()
        .filter((component) => component !== me
          && AGENT_FIELD_TYPE.test(page.statusOf(component)?.type ?? '')
          && page.ancestors(component).find((ancestor) => page.statusOf(ancestor)?.type === 'form') === me)
        .map((component) => ({
          name: String(component.getAgentState()?.name ?? ''),
          label: component.getAgentLabel() ?? null,
          set: (value) => component.getAgentActions().set({ value })
        }))
        .filter((field) => field.name);
    },

    agentFormFacts() {
      return {
        name: this.agentFormName(),
        fields: this.agentFields().map((field) => field.name),
        unsaved: this.agentUnsaved,
        submitting: Boolean(this.formIsSubmitting),
        readonly: Boolean(this.readonly),
        formErrors: this.formErrors ?? [],
        fieldErrors: this.fieldErrors ?? {}
      };
    },

    // Named as it is told to be (`aria-label` handed through), or by its
    // definition's name.
    getAgentLabel() {
      return this.$attrs?.['aria-label']
        || this.agentFormName()
        || undefined;
    },

    getAgentState() {
      return agentFormState(this.agentFormFacts());
    },

    // The hand goes to its button to send it: the one the form's template
    // hands over (`ref="submit"`).
    getAgentActionElement(action) {
      return action === 'submit' ? this.$refs.submit ?? null : null;
    },

    getAgentActions() {
      const writable = () => {
        if (this.readonly) {
          throw new AgentToolError('not_editable');
        }
      };

      return {
        fill: async ({ values }) => {
          writable();

          return agentFormFill(values ?? {}, this.agentFields());
        },
        // Sent as its button sends it; what the server answered told as the
        // server's form tells it.
        submit: async () => {
          writable();

          let response = null;

          try {
            response = await this.onSubmit();
          } catch (error) {
            return { ...agentFormOutcome(this.agentFormName(), { ok: false }, this.agentFormFacts()), error: error?.message ?? String(error) };
          }

          await this.$nextTick();
          const locale = this.app.getServiceOrFail(LocaleService);
          const notification = response?.notification?.message
            ? { type: response.notification.type, message: locale.trans(response.notification.message, {}, response.translations ?? {}) }
            : null;

          return agentFormOutcome(this.agentFormName(), {
            ok: response?.ok,
            notification,
            redirect: /redirect/i.test(String(response?.action?.type ?? '')) ? response?.action?.url ?? null : null
          }, this.agentFormFacts());
        },
        errors: () => agentFormErrors(this.agentFormFacts())
      };
    }
  }
};
</script>
