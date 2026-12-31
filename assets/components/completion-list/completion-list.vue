<script>
import Avatar from '../avatar/avatar.vue';

// The words a field offers while one types: a list against it, the one the
// arrows stand on lit. The keys are the field's, which keeps the caret
// (WithCompletionVueMixin); this is what is seen of it, and the pointer.
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-completion-list-completion-list',

  components: {
    Avatar
  },

  emits: ['choose', 'highlight'],

  props: {
    // [{ value, label, hint, description, avatar }] (CompletionHelper).
    items: {
      type: Array,
      required: true
    },
    index: {
      type: Number,
      default: 0
    },
    label: {
      type: String,
      default: null
    },
    // `above` the field, where it stands at the foot of the page.
    placement: {
      type: String,
      default: 'below'
    }
  },

  watch: {
    index() {
      this.$nextTick(() => this.$el.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }));
    }
  }
};
</script>
