<script>

import Spinner from '../spinner/spinner.vue';
import { rippleAgentPress } from '../../js/Helper/RippleHelper';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

// The twin of button.html.twig: the same three spans, the same classes. What the
// twig reads off its options, this reads off props; the click it cannot handle
// itself is emitted, since inside a vue tree the parent is what knows.
//
// `iconOnly`: an action of a bar of icons (`toolbar--action`) — its label
// its tooltip and its accessible name, not written —; `pressed`, a toggle of
// the bar — a pin, a full screen — on or off. One button for both: an agent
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
    // A toggle's state, said to assistive readers and drawn; null for a
    // button that is no toggle.
    pressed: {
      type: Boolean,
      default: null
    }
  },

  computed: {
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

    getAgentState() {
      // Unfolding what it controls, when the caller says so on it.
      const expanded = this.$el?.getAttribute?.('aria-expanded') ?? null;

      return {
        disabled: this.disabled || this.isLoading,
        submits: this.type === 'submit',
        confirms: false,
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
          this.$el.click();

          return { clicked: this.label };
        }
      };
    }
  }
};
</script>
