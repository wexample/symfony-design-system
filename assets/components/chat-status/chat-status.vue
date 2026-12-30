<script>
import ButtonMenu from '../button-menu/button-menu.vue';
import ProgressBar from '../progress-bar/progress-bar.vue';
import { numberFormat } from '../../js/Helper/NumberHelper';

const KIND_GAUGE = 'gauge';
const KIND_CHOICE = 'choice';

// Where a conversation stands and how its next messages are answered, on one
// quiet line at its foot: how full its memory is, which model answers, how
// hard it thinks. It knows none of these: only what fills up and what is
// chosen, whoever holds it naming them.
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-chat-status-chat-status',

  components: {
    ButtonMenu,
    ProgressBar
  },

  emits: ['change'],

  props: {
    // In the order they are read:
    // - `{ key, kind: 'gauge', label, value, max, warnAt }`: what fills up, in
    //   the warning's colour from `warnAt` on;
    // - `{ key, kind: 'choice', label, value, options: [{ value, label }],
    //   readonly }`: what is chosen, its options in a menu unless `readonly`.
    // One whose value is not known (null) is not drawn.
    items: {
      type: Array,
      required: true
    }
  },

  computed: {
    shownItems() {
      return this.items.filter(({ value }) => value !== null && value !== undefined);
    }
  },

  methods: {
    isGauge(item) {
      return item.kind === KIND_GAUGE;
    },

    isChoosable(item) {
      return item.kind === KIND_CHOICE && !item.readonly && Boolean(item.options?.length);
    },

    gaugeType(item) {
      return item.warnAt && item.value >= item.warnAt ? 'warning' : 'default';
    },

    // The share is drawn; the count it is made of, on hover.
    gaugeTitle(item) {
      return `${item.label}: ${numberFormat(item.value, 0)} / ${numberFormat(item.max, 0)}`;
    },

    // A value its options do not hold is still the one in force.
    choiceLabel(item) {
      return item.options?.find(({ value }) => value === item.value)?.label ?? String(item.value);
    },

    // The one in force ticked at its end, as a select's is.
    choiceMenu(item) {
      return item.options.map(({ value, label }) => ({
        type: 'button',
        trailingIcon: value === item.value ? 'ph:bold/check' : null,
        value,
        label
      }));
    },

    // Asked for, not taken: the value shown stays the one it is handed.
    choose(item, { value }) {
      if (value !== item.value) {
        this.$emit('change', { key: item.key, value });
      }
    }
  }
};
</script>
