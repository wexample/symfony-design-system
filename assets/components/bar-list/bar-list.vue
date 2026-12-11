<script>
import buildTranslatedBindings from '../../js/Helper/TranslationHelper';
import { confirmAskFor } from '../../js/Helper/ConfirmHelper';
import { loadIntoTarget } from '../../js/Helper/TargetHelper';
import { agentNamed } from '../../js/Helper/AgentNamedHelper';
import Bar from '../bar/bar.vue';
import DsButton from '../button/button.vue';
import ButtonTarget from '../button-target/button-target.vue';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';
import { agentPartAction, agentPartText } from '@wexample/symfony-loader/js/Helper/AgentPartHelper';
import AgentNavigation from '@wexample/symfony-loader/js/Class/AgentNavigation';

const DOMAIN = 'WexampleSymfonyDesignSystemBundle.components.bar-list.bar-list::';

// Past this many, an agent is told how many items there are rather than
// their names: it reads them with `items`.
const AGENT_TITLES_SHOWN = 30;

// What narrows a click on a row down to the row itself: pressing what it
// holds — a button, a link, a field — is not selecting it.
const ROW_CONTROLS = 'button, a, input, textarea, select, [contenteditable="true"]';

const translated = buildTranslatedBindings({
  resolvedOpenLabel: ['openLabel', `${DOMAIN}open`],
  resolvedRemoveLabel: ['removeLabel', `${DOMAIN}remove`],
  resolvedEmptyLabel: ['emptyLabel', `${DOMAIN}empty`]
});

// A list of bars. A short list of named things, a row each — a bar: its name, what qualifies
// it, what is done to it at its end —, in one block (`block--rows`): the
// steps of a scenario, its templates, the webhooks of a version. It draws the
// rows and runs the gestures every such list has — one selected, one opened
// beside the page, one taken off, asked first —; what each does is the
// caller's: it hands the items (`{ id, title, subtitle, icon }`), where one
// opens (`hrefOf`), how one is removed (`remove`, its api awaited), and takes
// the rest in slots (`title`, `actions`).
//
// Beside it: `abstract-entity-bar-list` reads a collection of the api a page
// at a time and does nothing to its rows; `person-list` and
// `conversation-list` are lists of their own kind.
//
// To an agent (`bar-list.ai.yml`), the same gestures by the items' names.
// A list with gestures of its own — a step made the entry — is a vue holding
// this one: its contract extends this one's, its actions add to these
// (`getAgentActions()` of the list it holds, drawn with `agent: false`).
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-bar-list-bar-list',

  components: {
    Bar,
    ButtonTarget,
    DsButton
  },

  emits: ['select'],

  props: {
    // `{ id, title, subtitle, icon }` each, and whatever the caller's slots read.
    items: {
      type: Array,
      required: true
    },
    // What the list is, said to assistive readers and to an agent.
    label: {
      type: String,
      default: null
    },
    // The icon of a row that names none.
    icon: {
      type: String,
      default: null
    },
    // What the block of rows is besides, in what holds it: the rows of a
    // list beside its detail (`list-detail--rows`).
    rowsClass: {
      type: String,
      default: null
    },
    // Nothing drawn while its items are read: not said empty meanwhile.
    loading: {
      type: Boolean,
      default: false
    },
    // A row clicked is selected (`select`, the item): the one the rest of the
    // page follows, marked by the caller's `selected` — its id.
    selectable: {
      type: Boolean,
      default: false
    },
    selected: {
      type: [String, Number],
      default: null
    },
    // Where an item opens, by `(item) => address`: its name and the icon at
    // its end lead there, in `target` — a panel, a modal —; with `page`, the
    // row itself is the link, the page left for it. None, or no address, it
    // opens nothing.
    hrefOf: {
      type: Function,
      default: null
    },
    target: {
      type: String,
      default: 'panel'
    },
    openIcon: {
      type: String,
      default: 'ph:bold/pencil-simple'
    },
    // How an item is taken off, by `(item) => promise`: the caller's api,
    // awaited — the list handed back without it once done. None, no bin.
    remove: {
      type: Function,
      default: null
    },
    // Which items may be taken off, by `(item) => boolean`: all, unless said.
    removable: {
      type: Function,
      default: null
    },
    // The question asked before one is, by `(item) => text`; none, it goes at once.
    removeConfirm: {
      type: Function,
      default: null
    },
    ...translated.props
  },

  computed: {
    ...translated.computed,

    // Each row a link to its page, over its whole width.
    rowLinks() {
      return this.target === 'page';
    },

    hasEnd() {
      return Boolean(this.$slots.actions || (this.hrefOf && !this.rowLinks) || this.remove);
    }
  },

  created() {
    // The bin of each row, by its item: its question is the agent's too.
    this.bins = {};
    // Each row's element, by what names its item as a part: shown to the
    // user by an agent (`show`).
    this.rows = {};
  },

  methods: {
    keyOf(item) {
      return String(item?.id ?? '');
    },

    titleOf(item) {
      return String(item?.title ?? '');
    },

    isSelected(item) {
      return this.selected !== null && this.keyOf(item) === String(this.selected);
    },

    hrefFor(item) {
      return this.hrefOf ? this.hrefOf(item) || null : null;
    },

    canRemove(item) {
      return Boolean(this.remove) && (!this.removable || this.removable(item));
    },

    setRow(key, row) {
      if (row) {
        this.rows[key] = row.$el ?? row;
      } else {
        delete this.rows[key];
      }
    },

    setBin(key, bin) {
      if (bin) {
        this.bins[key] = bin;
      } else {
        delete this.bins[key];
      }
    },

    // What the row leads to, when it is a link itself.
    rowHref(item) {
      return this.rowLinks ? this.hrefFor(item) : null;
    },

    onRowClick(item, event) {
      if (this.selectable && !event.target.closest(ROW_CONTROLS)) {
        this.select(item);
      }
    },

    select(item) {
      this.$emit('select', item);
    },

    // Opened where its name leads, the promise kept until it is there.
    open(item) {
      return loadIntoTarget(this.app, this.target, this.hrefFor(item), {});
    },

    // What an agent reads and does (`bar-list.ai.yml`): the items by their
    // names, each selected, opened, taken off as its row does it — the
    // question of its bin asked first, of the user. A gesture the caller did
    // not give the list is not offered (`null`).
    getAgentLabel() {
      return this.label || undefined;
    },

    getAgentState() {
      const selected = this.items.find((item) => this.isSelected(item));

      return {
        items: this.items.length > AGENT_TITLES_SHOWN ? this.items.length : this.items.map(this.titleOf),
        ...(this.selectable || selected ? { selected: selected ? this.titleOf(selected) : null } : {})
      };
    },

    // The item an agent named — by its name, or its id —, or an error naming
    // those there are. For the vue holding the list as well, its own actions
    // naming items the same way.
    agentItem(wanted) {
      return agentNamed(this.items, wanted, 'item', this.titleOf, this.keyOf);
    },

    agentLineOf(item) {
      return {
        item: this.titleOf(item),
        ...(item.subtitle ? { subtitle: String(item.subtitle) } : {}),
        // What its end says — a result, a count —, as list-detail reads its rows.
        ...(item.end ? { end: String(item.end) } : {}),
        ...(this.isSelected(item) ? { selected: true } : {})
      };
    },

    // What it shows to be read (find_text): its items, as `items` gives them,
    // each acted on by its own id (`list/item:<key>`).
    getAgentText() {
      return this.items.map((item) => agentPartText('item', this.agentPartKeyOf(item), this.agentLineOf(item), this.agentItemActions(item)));
    },

    // An item acted on by its own id: the list's action of that name, on it.
    getAgentPartAction(part, action) {
      return agentPartAction(part, action, 'item', ['select', 'open', 'remove'].filter((name) => this.getAgentActions()[name]));
    },

    // Where an item stands, for `show`: its row.
    getAgentPartElement(part) {
      const item = this.items.find((candidate) => `item:${this.agentPartKeyOf(candidate)}` === part);

      return item ? this.rows[this.agentPartKeyOf(item)] ?? null : null;
    },

    // What names an item as a part: its id, its name when it has none.
    agentPartKeyOf(item) {
      return this.keyOf(item) || this.titleOf(item);
    },

    // What may be done to this item, of the list's gestures.
    agentItemActions(item) {
      return [
        ...(this.selectable ? ['select'] : []),
        ...(this.hrefOf && this.hrefFor(item) ? ['open'] : []),
        ...(this.canRemove(item) ? ['remove'] : [])
      ];
    },

    getAgentActions() {
      return {
        items: () => ({ items: this.items.map(this.agentLineOf) }),
        select: this.selectable ? ({ item }) => {
          const found = this.agentItem(item);
          this.select(found);

          return { selected: this.titleOf(found) };
        } : null,
        open: this.hrefOf ? async ({ item }) => {
          const found = this.agentItem(item);

          if (!this.hrefFor(found)) {
            throw new AgentToolError('not_openable', { item: this.titleOf(found) });
          }

          // A page of its own: left for it, the agent told before it goes.
          if (this.rowLinks) {
            return new AgentNavigation(this.hrefFor(found), { opened: this.titleOf(found) });
          }

          await this.open(found);

          return { opened: this.titleOf(found) };
        } : null,
        remove: this.remove ? async ({ item }) => {
          const found = this.agentItem(item);

          if (!this.canRemove(found)) {
            throw new AgentToolError('not_removable', { item: this.titleOf(found) });
          }

          if (!(await confirmAskFor(this.app, this.bins[this.keyOf(found)]?.$el ?? this.$el))) {
            return { removed: null, refused: true };
          }

          await this.remove(found);
          await this.$nextTick();

          // Still there: the caller's api kept it, the page saying why.
          return { removed: this.items.some((candidate) => this.keyOf(candidate) === this.keyOf(found)) ? null : this.titleOf(found) };
        } : null
      };
    }
  }
};
</script>
