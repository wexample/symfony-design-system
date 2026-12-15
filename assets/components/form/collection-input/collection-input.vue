<script>
import { agentFieldCollectionActions, agentFieldCollectionState } from '../../../js/Helper/AgentFieldHelper';
import FormField from '../../_abstract/form-field/form-field.vue';
import { formFieldChangeTell } from '@wexample/symfony-loader/js/Helper/FormFieldChangeHelper';

const DOMAIN = 'WexampleSymfonyDesignSystemBundle.common.system::frontend.collection.';

let nextKey = 0;

// Several values of one kind, an item each, in their order, held as a list:
// one more added from `template`, any taken off, moved up and down. Each item
// is drawn by the `entry` slot — `{ value, update, itemName, index }` —, any
// field: the collection knows the list, not what each item is. With no slot,
// a text. Posted each under its index (`name[0]`, `name[1]`), by the form.
// `blocks`: each item a block (shapes/block), its field the block's body,
// what is done to it the block's aside — for items of several fields.
export default {
  extends: FormField,
  template: '#vue-template-wexample-symfony-design-system-bundle-components-form-collection-input-collection-input',
  emits: ['update:modelValue'],

  props: {
    modelValue: {
      type: Array,
      default: () => []
    },
    // What an item added starts from: an example to fill in.
    template: {
      type: null,
      default: ''
    },
    allowAdd: {
      type: Boolean,
      default: true
    },
    allowDelete: {
      type: Boolean,
      default: true
    },
    // Each item a block of its own, what is done to it — off, up, down —
    // in a column at its side (the block's aside): for items of several
    // fields.
    blocks: {
      type: Boolean,
      default: false
    }
  },

  data() {
    return {
      // Each item's key, kept with it as it moves: the field drawing it stays
      // the same element, its own state with it.
      keys: this.modelValue.map(() => nextKey++),
      // The list as last emitted, until the one holding it hands it back:
      // several items changed in one tick — fields answering one another —
      // each start from the last, none undoing another's.
      pending: null
    };
  },

  computed: {
    items() {
      return Array.isArray(this.modelValue) ? this.modelValue : [];
    },

    // The list as it stands now: the one last emitted while it is on its
    // way back, the one held otherwise.
    current() {
      return this.pending ?? this.items;
    },

    editable() {
      return !this.disabled && !this.readonly;
    },

    // Whether an item has anything done to it: taken off, or moved among
    // several — its column at the side drawn only then.
    actionable() {
      return this.editable && (this.allowDelete || this.items.length > 1);
    }
  },

  watch: {
    // Another list from outside: as many keys as items.
    modelValue(items) {
      this.pending = null;

      if (items.length !== this.keys.length) {
        this.keys = items.map((item, index) => this.keys[index] ?? nextKey++);
      }
    }
  },

  methods: {
    t(key) {
      return this.trans(`${DOMAIN}${key}`);
    },

    itemName(index) {
      return this.name ? `${this.name}[${index}]` : null;
    },

    // The list changed as a whole — an item added, taken off, moved —: held,
    // and told to the form as the field's own change (`form-field:change`),
    // its items' fields hearing that their list is no longer the same.
    emitItems(items, keys) {
      this.keys = keys;
      this.pending = items;
      this.$emit('update:modelValue', items);

      if (this.name && this.$el) {
        formFieldChangeTell(this.$el, { name: this.name, value: String(items.length), settled: true, reaction: false });
      }
    },

    update(index, value) {
      const items = [...this.current];

      items[index] = value;
      this.pending = items;
      this.$emit('update:modelValue', items);
    },

    // A copy of the example, so that items added from it do not share it.
    add() {
      const value = this.template !== null && typeof this.template === 'object' ? JSON.parse(JSON.stringify(this.template)) : this.template;

      this.emitItems([...this.current, value], [...this.keys, nextKey++]);
    },

    remove(index) {
      this.emitItems(this.current.filter((item, at) => at !== index), this.keys.filter((key, at) => at !== index));
    },

    // One place up or down, never past either end.
    move(index, direction) {
      const to = direction === 'up' ? index - 1 : index + 1;

      if (to < 0 || to >= this.current.length) {
        return;
      }

      const items = [...this.current];
      const keys = [...this.keys];

      [items[index], items[to]] = [items[to], items[index]];
      [keys[index], keys[to]] = [keys[to], keys[index]];
      this.emitItems(items, keys);
    },

    // What an agent reads and does (`collection-input.ai.yml`): its items, as
    // the server's field says them (AgentFieldHelper).
    getAgentState() {
      return agentFieldCollectionState(this.agentFieldFacts(), { add: this.editable && this.allowAdd, remove: this.editable && this.allowDelete });
    },

    agentFieldFacts() {
      return { ...FormField.methods.agentFieldFacts.call(this), value: this.items };
    },

    getAgentActions() {
      const settle = () => this.$nextTick();

      return agentFieldCollectionActions({
        read: () => this.items,
        add: async (value) => {
          this.add();
          await settle();

          if (value !== undefined) {
            this.update(this.items.length - 1, value);
            await settle();
          }
        },
        remove: async (index) => {
          this.remove(index);
          await settle();
        },
        // One place at a time, as its arrows move it.
        move: async (index, to) => {
          for (let at = index; at !== to; at += to > at ? 1 : -1) {
            this.move(at, to > at ? 'down' : 'up');
            await settle();
          }
        },
        canAdd: () => this.editable && this.allowAdd,
        canRemove: () => this.editable && this.allowDelete,
        written: () => ({ ...this.agentValueState(), value: this.items })
      });
    }
  }
};
</script>
