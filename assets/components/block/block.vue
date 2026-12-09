<script>
import IconService from '@wexample/symfony-loader/js/Services/IconService';

// The twin of block.html.twig: a title naming what it holds, a sentence
// saying what it is about, its body (the default slot), its foot (`footer`);
// `leading` before the title, `trailing` at its end. Titled or described, a
// region of the page to an agent — its title the label, its description read
// with the region —, taking no level of the page's frame.
//
// Named in a vue's components `DsBlock`, `<ds-block>`, as the system's other
// elements whose name is a common word.
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-block-block',

  props: {
    title: {
      type: String,
      default: null
    },
    // What the block is about, in a sentence or two, before what it holds.
    description: {
      type: String,
      default: null
    },
    // An icon of the system before the title, in place of `leading`.
    icon: {
      type: String,
      default: null
    },
    heading: {
      type: String,
      default: 'h2'
    },
    card: {
      type: Boolean,
      default: false
    },
    compact: {
      type: Boolean,
      default: false
    },
    placeholder: {
      type: Boolean,
      default: false
    },
    padded: {
      type: Boolean,
      default: false
    },
    bodyClass: {
      type: String,
      default: null
    },
    // Added to the foot's classes: `block--footer--end`, its one action at the end.
    footerClass: {
      type: String,
      default: null
    },
    extraClass: {
      type: String,
      default: null
    }
  },

  computed: {
    classes() {
      return [
        'block',
        this.card ? 'block--card' : null,
        this.compact ? 'block--compact' : null,
        this.placeholder ? 'block--placeholder' : null,
        this.padded ? 'block--padded' : null,
        this.extraClass
      ];
    },

    iconHtml() {
      return this.icon ? this.app.getServiceOrFail(IconService).icon(this.icon) : null;
    },

    hasTitle() {
      return Boolean(this.title || this.iconHtml || this.$slots.leading || this.$slots.trailing);
    },

    zone() {
      return this.title || this.description ? 'block' : null;
    }
  }
};
</script>
