<script>
import { domReadText } from '@wexample/js-helpers/Helper/Dom';
import IconService from '@wexample/symfony-loader/js/Services/IconService';
import { STATUS_ICON_GLYPHS } from '../status-icon/status-icon.vue';

// The twin of components/marker/marker.html.twig: same tones, same glyphs,
// same markup. The glyph map is the circle's, so the two forms of a state
// never drift apart — a running state has none there, and is named here, the
// capsule having no arc to draw it with.
//
// Named in a vue's components otherwise than `Marker` — `DsMarker: Marker`,
// `<ds-marker>` —: `<marker>` is an element of SVG, which the template
// compiler keeps as such, the component never drawn.
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-marker-marker',

  props: {
    // A state (`success`, `running`…), the neutral one for a name or a
    // version, or a category (`cat-mint`). The tone is the whole of what tells
    // one marker from another.
    tone: {
      type: String,
      default: 'neutral'
    },
    // In words.
    label: {
      type: String,
      default: null
    },
    // How many of it there are, which qualifies what the marker says rather
    // than being it.
    count: {
      default: null
    },
    // Read by the dozen, in a cell: gives up the room it takes standing alone.
    compact: {
      type: Boolean,
      default: false
    },
    // Overrides what a state would put inside, and the only way a tone with
    // no glyph of its own gets one.
    glyph: {
      type: String,
      default: null
    },
    // What it says under the pointer, in the design system's tooltip; said out
    // loud where the glyph is all there is.
    title: {
      type: String,
      default: null
    },
    // Taken off by the reader — a filter, a path laid over a view —: a cross
    // at its end, its words what it does (`dismiss`). Here only: a marker of
    // the twig side has nothing to take it off with.
    dismissLabel: {
      type: String,
      default: null
    }
  },

  emits: ['dismiss'],

  computed: {
    classes() {
      return [
        'marker',
        `marker--${this.tone}`,
        this.compact ? 'marker--compact' : null
      ];
    },

    glyphName() {
      return this.glyph
        ?? STATUS_ICON_GLYPHS[this.tone]
        ?? (this.tone === 'running' ? 'ph:bold/circle-notch' : null);
    },

    glyphHtml() {
      return this.glyphName
        ? this.app.getServiceOrFail(IconService).icon(this.glyphName)
        : null;
    },

    hasLabel() {
      return this.label !== null && this.label !== '';
    },

    dismissHtml() {
      return this.dismissLabel ? this.app.getServiceOrFail(IconService).icon('ph:bold/x') : null;
    },

    hasCount() {
      return this.count !== null && this.count !== '' && this.count !== undefined;
    }
  },

  methods: {
    // To an agent (`marker.ai.yml`, shared with marker.ts): its words — what
    // its slot adds included —, or the name a glyph alone carries.
    getAgentLabel() {
      return domReadText(this.$el.querySelector('.marker--label')) || this.title || undefined;
    },

    getAgentState() {
      return {
        tone: this.tone,
        ...(this.hasCount ? { count: this.count } : {})
      };
    }
  }
};
</script>
