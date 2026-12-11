<script>
import buildTranslatedBindings from '../../js/Helper/TranslationHelper';
import { rippleAgentPress } from '../../js/Helper/RippleHelper';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

const translated = buildTranslatedBindings({
  resolvedLabel: [
    'label',
    'WexampleSymfonyDesignSystemBundle.common.system::frontend.pagination.label'
  ],
  resolvedPreviousLabel: [
    'previousLabel',
    'WexampleSymfonyDesignSystemBundle.common.system::frontend.pagination.previous'
  ],
  resolvedNextLabel: [
    'nextLabel',
    'WexampleSymfonyDesignSystemBundle.common.system::frontend.pagination.next'
  ],
  resolvedPageLabel: [
    'pageLabel',
    'WexampleSymfonyDesignSystemBundle.common.system::frontend.pagination.page'
  ],
  resolvedEllipsisLabel: [
    'ellipsisLabel',
    'WexampleSymfonyDesignSystemBundle.common.system::frontend.pagination.ellipsis'
  ]
});

export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-pagination-pagination',

  props: {
    ...translated.props,
    // Zero indexed, matching the API.
    page: {
      type: Number,
      default: 0
    },
    pagesCount: {
      type: Number,
      default: null
    },
    // Tri-state: true, false, or null when the API did not tell.
    // A single page hides the pager when true. Shown by default, its arrows
    // off: a list that says nothing of its pages leaves the reader wondering
    // whether there are more.
    hideSingle: {
      type: Boolean,
      default: false
    },
    hasMore: {
      default: null
    },
    // Forces the prev/next form even when the page count is known.
    compact: {
      type: Boolean,
      default: false
    },
    maxVisiblePages: {
      type: Number,
      default: 7
    },
    disabled: {
      type: Boolean,
      default: false
    }
  },

  emits: ['change'],

  created() {
    // The button of each page drawn, by its place among those drawn
    // (`visiblePages`), as the template keys them: where the agent's hand
    // goes. Not reactive: read as it asks.
    this.numbers = {};
  },

  computed: {
    ...translated.computed,

    // Without a page count there is nothing to enumerate, so the pager falls
    // back to prev/next.
    isCompact() {
      return this.compact || !this.pagesCount;
    },

    isVisible() {
      if (typeof this.pagesCount === 'number') {
        return !this.hideSingle || this.pagesCount > 1;
      }

      return this.page > 0 || this.hasMore === true;
    },

    hasPrevious() {
      return this.page > 0;
    },

    hasNext() {
      if (this.pagesCount) {
        return this.page < this.pagesCount - 1;
      }

      return this.hasMore !== false;
    },

    compactStatus() {
      const current = `${this.resolvedPageLabel} ${this.page + 1}`;

      return this.pagesCount ? `${current} / ${this.pagesCount}` : current;
    },

    // Page numbers to render, with null standing for an ellipsis gap.
    visiblePages() {
      const count = this.pagesCount;

      if (!count || count <= 1) {
        return [0];
      }

      const max = Math.max(5, this.maxVisiblePages);

      if (count <= max) {
        return Array.from({ length: count }, (value, index) => index);
      }

      // Reserve three slots for the first page, the last page and one ellipsis.
      const side = Math.floor((max - 3) / 2);
      const wanted = new Set([0, count - 1, this.page]);

      for (let offset = 1; offset <= side; offset++) {
        wanted.add(this.page - offset);
        wanted.add(this.page + offset);
      }

      const sorted = [...wanted]
        .filter((entry) => entry >= 0 && entry < count)
        .sort((left, right) => left - right);

      const output = [];
      let previous = null;

      sorted.forEach((entry) => {
        if (previous !== null && entry - previous > 1) {
          output.push(null);
        }

        output.push(entry);
        previous = entry;
      });

      return output;
    }
  },

  methods: {
    setNumber(place, button) {
      if (button) {
        this.numbers[place] = button;
      } else {
        delete this.numbers[place];
      }
    },

    // What an agent reads and does (`pagination.ai.yml`): pages counted from
    // one, as the reader counts them. Named by how many there are — read in
    // the page's frame, never guessed; the page read is its state, the name
    // kept while it moves —, and out of sight with one page only: there is
    // nowhere else to go.
    getAgentExposure() {
      return this.pagesCount !== null && this.pagesCount !== undefined && this.pagesCount <= 1 ? false : undefined;
    },

    getAgentOverview() {
      return { page: this.page + 1, ...(this.pagesCount ? { pages: this.pagesCount } : {}) };
    },

    getAgentState() {
      return {
        page: this.page + 1,
        pages: this.pagesCount ?? undefined,
        hasPrevious: this.hasPrevious,
        hasNext: this.hasNext
      };
    },

    getAgentActions() {
      return {
        go: async ({ page }) => this.selectAssisted(Number(page) - 1, this.numbers[this.visiblePages.indexOf(Number(page) - 1)] ?? null),
        next: async () => this.selectAssisted(this.page + 1, this.$refs.next ?? null),
        previous: async () => this.selectAssisted(this.page - 1, this.$refs.previous ?? null)
      };
    },

    // Pressed where the reader sees it, when the page is drawn, then selected.
    async selectAssisted(page, button) {
      if (page < 0 || (this.pagesCount && page > this.pagesCount - 1)) {
        throw new AgentToolError('unknown_page', { page: page + 1, ...(this.pagesCount ? { pages: this.pagesCount } : {}) });
      }

      await rippleAgentPress(this.app, button ?? null);
      this.select(page);

      return { page: page + 1 };
    },

    select(page) {
      if (this.disabled || page === this.page || page < 0) {
        return;
      }

      if (this.pagesCount && page > this.pagesCount - 1) {
        return;
      }

      this.$emit('change', page);
      this.logAgentEvent(`Went to page ${page + 1}`, { key: 'page', detail: { page: page + 1 } });
    }
  }
};
</script>
