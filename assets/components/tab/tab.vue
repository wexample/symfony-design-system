<script>
import { rippleAgentPress } from '../../js/Helper/RippleHelper';
import { tabsFit, tabsRevealActive, tabsScrollBy, tabsWatch } from '../../js/Helper/TabsHelper';
import { agentTabKey, agentTabNames } from '../../js/Helper/AgentTabsHelper';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

// A bar of tabs fits the width it is given: its words while they fit, its
// icons alone where every tab has one, past that the bar scrolled between two
// arrows — the same as the server bar (tab.ts), the logic written once
// (TabsHelper).
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-tab-tab',

  // `app` is a global property of the vue application, not a prop: declaring it
  // here left it undefined for every parent that did not pass it by hand, and
  // getItemIcon() reads a service off it.
  props: {
    items: {
      type: Array,
      required: true,
      default: () => []
    },
    activeKey: {
      type: String,
      default: ''
    },
    fill: {
      type: Boolean,
      default: false
    },
    compact: {
      type: Boolean,
      default: false
    }
  },

  computed: {
    resolvedItems() {
      return this.items.filter((item) => item && item.visible !== false);
    },

    resolvedTabsClass() {
      return {
        'tabs--fill': this.fill,
        'tabs--compact': this.compact
      };
    }
  },

  watch: {
    activeKey() {
      this.$nextTick(() => tabsRevealActive(this.$el));
    },

    // Other tabs, other words: the bar laid out again.
    resolvedItems() {
      this.$nextTick(() => tabsFit(this.$el));
    }
  },

  created() {
    // Each tab's element, by its key: focused, pressed by an agent's hand.
    // Not reactive: read as it is asked.
    this.tabs = {};
  },

  mounted() {
    this.unwatchFit = tabsWatch(this.$el);
  },

  beforeUnmount() {
    this.unwatchFit?.();
  },

  methods: {
    setTab(key, el) {
      if (el) {
        this.tabs[key] = el;
      } else {
        delete this.tabs[key];
      }
    },

    scrollTabs(direction) {
      tabsScrollBy(this.$el, direction);
    },

    isActive(item) {
      return item.key === this.activeKey;
    },

    onClickTab(event, item) {
      event.preventDefault();

      if (!item || !item.key || item.disabled) {
        return;
      }

      if (this.isActive(item)) {
        return;
      }

      this.$emit('change', item.key, item);
    },

    // The arrows move from a tab to the next, the ends reached with Home and
    // End: the tab reached is shown, as a list of tabs answers the keyboard.
    onKeydown(event) {
      const steps = { ArrowRight: 1, ArrowLeft: -1, Home: 'first', End: 'last' };
      const step = steps[event.key];
      const items = this.resolvedItems.filter((item) => !item.disabled);

      if (!step || !items.length || !event.target.closest?.('.tabs--item')) {
        return;
      }

      event.preventDefault();

      const current = items.findIndex((item) => this.isActive(item));
      const next = step === 'first' ? 0
        : step === 'last' ? items.length - 1
          : (current + step + items.length) % items.length;

      if (items[next] && !this.isActive(items[next])) {
        // The tab reached takes the focus itself: whoever holds the bar may
        // show its view only once it has what the view needs.
        this.tabs[items[next].key]?.focus();
        this.$emit('change', items[next].key, items[next]);
      }
    },

    // What an agent reads and does (`tab.ai.yml`, shared with the server's
    // bar): the tabs by their words, one opened as the reader presses it —
    // whoever holds the bar shows its view.
    // Named by its own name when it has one; its tabs at a glance, in the
    // page's frame (`overview`): what `open` takes.
    getAgentOverview() {
      return { tabs: agentTabNames(this.resolvedItems.map((item) => String(item.label ?? item.key))) };
    },

    getAgentLabel() {
      return this.$el?.getAttribute?.('aria-label') || undefined;
    },

    getAgentState() {
      const current = this.resolvedItems.find((item) => this.isActive(item));

      return { current: current ? String(current.label ?? current.key) : null };
    },

    getAgentFrameElement() {
      return this.$el;
    },

    getAgentActions() {
      const read = (item) => ({
        tab: String(item.label ?? item.key),
        current: this.isActive(item),
        ...(item.disabled ? { disabled: true } : {})
      });

      return {
        tabs: () => this.resolvedItems.map(read),
        open: async ({ tab }) => {
          const { item, el } = this.findAgentTab(tab);

          if (item.disabled) {
            throw new AgentToolError('tab_disabled', { tab });
          }

          await rippleAgentPress(this.app, el);
          el.click();

          return { ...read(item), current: true };
        },
        point: ({ tab }, context) => {
          this.app.services.agentTools?.pointer.point([this.findAgentTab(tab).el], context);

          return { pointed: 1 };
        }
      };
    },

    // The tab named — its words or its key —, or an error naming the ones
    // there are.
    findAgentTab(name) {
      const wanted = agentTabKey(name);
      const index = this.resolvedItems.findIndex((item) => agentTabKey(item.label) === wanted
        || agentTabKey(item.key) === wanted);
      const el = index >= 0 ? this.tabs[this.resolvedItems[index].key] ?? null : null;

      if (!el) {
        throw new AgentToolError('unknown_tab', { tab: name, tabs: this.resolvedItems.map((item) => item.label ?? item.key) });
      }

      return { item: this.resolvedItems[index], el };
    },

    getItemIcon(item) {
      if (!item?.icon) {
        return '';
      }

      const iconService = this.app.getServiceOrFail('icon');
      return iconService.icon(item.icon);
    }
  }
};
</script>
