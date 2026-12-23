<script>
import Spinner from '../spinner/spinner.vue';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

// The twin of cover.html.twig: the band across the head of a page — a
// picture, a video, or what the slot puts there (an animation) —, the missing
// picture while there is none (`placeholder`), alive while one is made
// (`pending`), its words over its foot, a portrait astride it (`portrait`, or
// slot `portrait`), what they owe whoever made them under it (slot
// `credit`), its tools over its top end corner (slot `float`) — the first
// of them its own when what it shows is made by the application (`regenerate`):
// made again, alive meanwhile. To an agent (`cover.ai.yml`), what it shows
// and whether it is being made; made again as its button does.
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-cover-cover',

  components: {
    Spinner
  },

  props: {
    // Wider than the page it opens: `full`, the body's whole width; `large`,
    // held to a full HD screen's.
    bleed: {
      type: String,
      default: null
    },
    // Cut in long curves rather than square: its top corners rounded as an
    // ellipse, the page's ground rising over its foot in the same curve.
    curved: {
      type: Boolean,
      default: false
    },
    src: {
      type: String,
      default: null
    },
    video: {
      type: String,
      default: null
    },
    alt: {
      type: String,
      default: ''
    },
    title: {
      type: String,
      default: null
    },
    subtitle: {
      type: String,
      default: null
    },
    // A picture of whom the page is about, round, astride the band's foot.
    portrait: {
      type: String,
      default: null
    },
    portraitAlt: {
      type: String,
      default: ''
    },
    // `square` for a mark rather than a face: an organisation's logo.
    portraitShape: {
      type: String,
      default: null
    },
    height: {
      type: String,
      default: null
    },
    // One is being made: the band says so, alive, over what it holds; true,
    // or the words to say it with.
    pending: {
      type: [Boolean, String],
      default: false
    },
    // What it shows made again — drawn, generated — by the caller, a
    // function: its button over the corner, waiting while `pending`.
    regenerate: {
      type: Function,
      default: null
    },
    // What that button says: « Draw the cover again ».
    regenerateLabel: {
      type: String,
      default: ''
    }
  },

  methods: {
    getAgentLabel() {
      return this.alt || this.title || undefined;
    },

    getAgentState() {
      return {
        shows: this.video ? 'video' : this.src || this.$slots.default ? 'picture' : 'nothing',
        ...(this.pending ? { pending: true } : {}),
        ...(this.regenerate ? { regenerable: true } : {})
      };
    },

    getAgentActions() {
      return {
        // Asked, not waited for: making it takes from seconds to minutes —
        // the state says when it is done (`pending`).
        regenerate: this.regenerate ? () => {
          if (this.pending) {
            throw new AgentToolError('pending');
          }

          void this.regenerate();

          return { started: true };
        } : null
      };
    }
  },

  computed: {
    pendingLabel() {
      return typeof this.pending === 'string' && this.pending
        ? this.pending
        : this.trans('WexampleSymfonyDesignSystemBundle.common.system::frontend.placeholder.pending');
    }
  }
};
</script>
