<script>

import Spinner from '../spinner/spinner.vue';
import { rippleAgentPress } from '../../js/Helper/RippleHelper';
import { confirmAskFor } from '../../js/Helper/ConfirmHelper';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

// The twin of button.html.twig: the same three spans, the same classes. What the
// twig reads off its options, this reads off props; the click it cannot handle
// itself is emitted, since inside a vue tree the parent is what knows.
//
// `iconOnly`: an icon alone — its label its tooltip and its accessible
// name, not written —, an action of a bar (`toolbar--action`) or, `shape`
// `action`, of a line or a card (`action-icon`); `pressed`, a toggle — a
// pin, a full screen — on or off. One button for both: an agent
// presses either through the same contract (`button.ai.yml`).
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-button-button',

  components: {
    Spinner
  },

  emits: ['click'],

  props: {
    label: {
      type: String,
      required: true
    },
    icon: {
      type: String,
      default: null
    },
    type: {
      type: String,
      default: 'button'
    },
    disabled: {
      type: Boolean,
      default: false
    },
    isLoading: {
      type: Boolean,
      default: false
    },
    extraClass: {
      type: String,
      default: null
    },
    iconOnly: {
      type: Boolean,
      default: false
    },
    // The shape of an icon alone: an action of a bar (`toolbar`,
    // `toolbar--action`), or of a line, a card, a list (`action`,
    // `action-icon`).
    shape: {
      type: String,
      default: 'toolbar'
    },
    // A toggle's state, said to assistive readers and drawn; null for a
    // button that is no toggle.
    pressed: {
      type: Boolean,
      default: null
    },
    // Asked before anything happens, whoever presses it — the reader or an
    // agent —, nothing happening when refused: `{ title?, message, accept? }`,
    // or the message alone, as the twig twin's `confirm`.
    confirm: {
      type: [Object, String],
      default: null
    }
  },

  computed: {
    confirmation() {
      return typeof this.confirm === 'string' ? { message: this.confirm } : this.confirm;
    },

    iconHtml() {
      return this.icon ? this.app.getServiceOrFail('icon').icon(this.icon) : '';
    }
  },

  methods: {
    // What an agent reads and does (`button.ai.yml`, shared with the twig
    // twin): pressed as the reader presses it, the parent hearing the click.
    getAgentLabel() {
      return this.label || undefined;
    },

    // Pressed: the confirmation asked first, when it has one — the click
    // said to the parent once accepted. Whether it went through.
    async press(event) {
      if (this.confirmation?.message && !(await confirmAskFor(this.app, this.$el))) {
        return false;
      }

      this.$emit('click', event);

      return true;
    },

    getAgentState() {
      // Unfolding what it controls, when the caller says so on it.
      const expanded = this.$el?.getAttribute?.('aria-expanded') ?? null;

      return {
        disabled: this.disabled || this.isLoading,
        submits: this.type === 'submit',
        confirms: Boolean(this.confirmation?.message),
        ...(this.pressed !== null ? { pressed: this.pressed } : {}),
        ...(expanded !== null ? { expanded: expanded === 'true' } : {})
      };
    },

    getAgentActions() {
      return {
        click: async () => {
          if (this.disabled || this.isLoading) {
            throw new AgentToolError('disabled', { button: this.label });
          }

          await rippleAgentPress(this.app, this.$el);

          // Asked of the user when it asks first: refused, nothing happens.
          return (await this.press(new MouseEvent('click'))) ? { clicked: this.label } : { clicked: this.label, refused: true };
        }
      };
    }
  }
};
</script>
