<script>
import AbstractLiveUpdateStatusVueMixin from "../../js/Vue/AbstractLiveUpdateStatusVueMixin";

// What the page exchanges with the server in the background, in the footer:
// its live connection, then its requests (AbstractLiveUpdateStatusVueMixin).
export default {
  mixins: [AbstractLiveUpdateStatusVueMixin],
  template: '#vue-template-wexample-symfony-design-system-bundle-components-live-update-status-live-update-status',
};
</script>
