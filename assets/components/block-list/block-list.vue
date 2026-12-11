<script>
import IconService from '@wexample/symfony-loader/js/Services/IconService';
import buildTranslatedBindings from '../../js/Helper/TranslationHelper';
import { confirmAskFor } from '../../js/Helper/ConfirmHelper';
import Disclosure from '../disclosure/disclosure.vue';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';
import { promiseAllSettledWithin } from '@wexample/js-helpers/Helper/Promise';

// How long an agent's move or removal waits for the caller to hand the list
// back as it now stands, before answering all the same.
const AGENT_LISTED_MS = 8000;

const DOMAIN = 'WexampleSymfonyDesignSystemBundle.components.block-list.block-list::';

const translated = buildTranslatedBindings({
  resolvedUpLabel: ['upLabel', `${DOMAIN}up`],
  resolvedDownLabel: ['downLabel', `${DOMAIN}down`],
  resolvedRemoveLabel: ['removeLabel', `${DOMAIN}remove`],
  resolvedEmptyLabel: ['emptyLabel', `${DOMAIN}empty`]
});

// An ordered list of things edited one by one: each a line folded on its
// body, moved up and down, taken off, more added under the list. It says what
// was asked and changes nothing itself: the caller answers `move` and
// `remove` with its api, then hands the list back as it now stands.
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-block-list-block-list',

  components: {
    Disclosure
  },

  emits: ['move', 'remove'],

  props: {
    items: {
      type: Array,
      required: true
    },
    // What tells an item from the others, kept across a reorder.
    itemKey: {
      type: String,
      default: 'id'
    },
    // The item opened — the one just added, for its form to be filled.
    openKey: {
      type: [String, Number],
      default: null
    },
    // Read only: no arrows, no bin, nothing added.
    readonly: {
      type: Boolean,
      default: false
    },
    // The question asked before an item is taken off; none, it goes at once.
    removeConfirm: {
      type: String,
      default: null
    },
    // What the list is, said to assistive readers and to an agent: the
    // part of a form it edits, the rules of a contract.
    label: {
      type: String,
      default: null
    },
    ...translated.props
  },

  computed: {
    ...translated.computed
  },

  created() {
    // Not reactive: what an agent reads at the time it asks.
    this.disclosures = {};
    // The bin of each item, by its place: its question is the agent's too.
    this.bins = {};
  },

  methods: {
    // What an agent reads and does (`block-list.ai.yml`): its items by their
    // place and the line the user reads, each moved, taken off as their
    // line's controls do — the caller asked the same, the answer once it has
    // handed the list back. Each item's line is a disclosure of its own,
    // opened as any is; its fields, once open, are on the page.
    getAgentLabel() {
      return this.label || undefined;
    },

    getAgentState() {
      return { items: this.items.length, ...(this.readonly ? { readonly: true } : {}) };
    },

    getAgentActions() {
      return {
        items: () => ({
          items: this.items.map((item, index) => ({
            item: index + 1,
            label: this.agentLineOf(index),
            ...(this.agentDisclosure(index)?.isOpen ? { open: true } : {})
          }))
        }),
        move: async ({ item, direction }) => {
          this.agentWritable();
          const index = this.agentIndex(item);
          const to = direction === 'up' ? index - 1 : index + 1;

          if (!['up', 'down'].includes(direction) || to < 0 || to >= this.items.length) {
            throw new AgentToolError('cannot_move', { item: index + 1, direction, items: this.items.length });
          }

          await this.agentAfterChange(() => this.move(this.items[index], index, direction));

          return { moved: index + 1, to: to + 1 };
        },
        // Pressed as its bin is: the question asked first, of the user.
        remove: async ({ item }) => {
          this.agentWritable();
          const index = this.agentIndex(item);
          const bin = this.bins[index] ?? null;
          let asked = false;

          await this.agentAfterChange(async () => {
            asked = await confirmAskFor(this.app, bin ?? this.$el);

            if (asked) {
              this.$emit('remove', this.items[index]);
            }
          });

          return asked ? { removed: index + 1 } : { removed: null, refused: true };
        }
      };
    },

    // An item by its place, from 1, or by its line as the user reads it.
    agentIndex(item) {
      const place = Number(item);

      if (Number.isInteger(place) && place >= 1 && place <= this.items.length) {
        return place - 1;
      }

      const wanted = String(item ?? '').trim().toLowerCase();
      const index = this.items.findIndex((_, candidate) => (this.agentLineOf(candidate) ?? '').toLowerCase() === wanted);

      if (index === -1) {
        throw new AgentToolError('unknown_item', { item, items: this.items.map((_, candidate) => this.agentLineOf(candidate)) });
      }

      return index;
    },

    agentLineOf(index) {
      return this.agentDisclosure(index)?.getAgentLabel() ?? `#${index + 1}`;
    },

    // Each item's line, by its place: a list of refs in a `v-for` keeps no
    // order, a ref per place does.
    agentDisclosure(index) {
      return this.disclosures[index] ?? null;
    },

    setBin(index, bin) {
      if (bin) {
        this.bins[index] = bin;
      } else {
        delete this.bins[index];
      }
    },

    setDisclosure(index, disclosure) {
      if (disclosure) {
        this.disclosures[index] = disclosure;
      } else {
        delete this.disclosures[index];
      }
    },

    agentWritable() {
      if (this.readonly) {
        throw new AgentToolError('not_editable');
      }
    },

    // The caller asked, the answer once it has handed the list back — or
    // after a while all the same.
    async agentAfterChange(ask) {
      let stop = () => {};
      const listed = new Promise((resolve) => {
        stop = this.$watch('items', () => resolve(), { deep: true });
      });

      try {
        await ask();
        await promiseAllSettledWithin([listed], AGENT_LISTED_MS);
      } finally {
        stop();
      }
    },

    keyOf(item) {
      return String(item?.[this.itemKey] ?? '');
    },

    isOpen(item) {
      return this.openKey !== null && this.openKey !== undefined && this.keyOf(item) === String(this.openKey);
    },

    renderIcon(name) {
      return this.app.getServiceOrFail(IconService).icon(name);
    },

    // One place up or down: the direction, and the place it goes to.
    move(item, index, direction) {
      const to = direction === 'up' ? index - 1 : index + 1;

      if (to < 0 || to >= this.items.length) {
        return;
      }

      this.$emit('move', item, direction, to);
    },

    async remove(item, event) {
      if (!(await confirmAskFor(this.app, event.currentTarget))) {
        return;
      }

      this.$emit('remove', item);
    }
  }
};
</script>
