<script>
// The twin of empty.html.twig: what stands where there is nothing to show.
// To an agent (`empty.ai.yml`, shared with empty.ts), named by its message.
// Named in a vue's components `DsEmpty`, `<ds-empty>`.
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-empty-empty',

  props: {
    message: {
      type: String,
      required: true
    },
    extraClass: {
      type: String,
      default: null
    }
  },

  methods: {
    getAgentLabel() {
      return this.message || undefined;
    }
  }
};
</script>
