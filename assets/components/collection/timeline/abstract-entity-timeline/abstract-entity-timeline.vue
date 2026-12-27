<script>
import AbstractEntityCollectionVueMixin from "../../../../js/Vue/AbstractEntityCollectionVueMixin";
import AbstractEntityCollectionQueryVueMixin from "../../../../js/Vue/AbstractEntityCollectionQueryVueMixin";
import buildTranslatedBindings from "../../../../js/Helper/TranslationHelper";
import { actionItemRun } from "../../../../js/Helper/ActionItemHelper";
import { markdownRender } from "../../../../js/Helper/MarkdownHelper";
import DsButton from "../../../button/button.vue";
import FilterBar from "../../../filter-bar/filter-bar.vue";
import Marker from "../../../marker/marker.vue";
import Pagination from "../../../pagination/pagination.vue";
import SearchInput from "../../../search-input/search-input.vue";
import Spinner from "../../../spinner/spinner.vue";

const translated = buildTranslatedBindings({
  resolvedLoadingLabel: [
    'loadingLabel',
    'WexampleSymfonyDesignSystemBundle.common.system::frontend.loading'
  ],
  resolvedEmptyLabel: [
    'emptyLabel',
    'WexampleSymfonyDesignSystemBundle.common.system::frontend.no_data'
  ]
});

const T = 'WexampleSymfonyDesignSystemBundle.common.system::frontend.table.';

// A collection read as a history: one item of the timeline per entity, the
// latest first unless the api says otherwise — a journal, a log of
// decisions, the events of a record. The table's sibling: the same reading
// (AbstractEntityCollectionVueMixin) and the same asking — words searched,
// filters of its bar, order, page, kept where the reader finds them again
// (AbstractEntityCollectionQueryVueMixin) —, a shape that fits what is read
// at length rather than compared.
export default {
  template: "#vue-template-wexample-symfony-design-system-bundle-vue-collection-timeline-abstract-entity-timeline",

  mixins: [AbstractEntityCollectionVueMixin, AbstractEntityCollectionQueryVueMixin],

  components: {
    DsButton,
    FilterBar,
    Marker,
    Pagination,
    SearchInput,
    Spinner
  },

  props: {
    ...translated.props
  },

  data() {
    return {
      // Read at length: fewer at a time than a table.
      pageLength: 20,
      // The pages under the items, and above them too once the list is long.
      paginationPosition: 'bottom'
    };
  },

  computed: {
    ...translated.computed,

    items() {
      return this.entities.map((entity) => {
        const item = this.getTimelineItem(entity);

        return {
          key: this.getEntityKey(entity),
          entity,
          ...item,
          html: item.markdown ? markdownRender(item.markdown) : null,
          actions: (item.actions ?? []).filter(Boolean),
          links: (item.links ?? []).filter(Boolean)
        };
      });
    },

    hasBar() {
      return this.searchable || this.barFilters.length > 0 || this.showCount;
    },

    total() {
      return this.pagination?.total ?? this.entities.length;
    }
  },

  methods: {
    /**
     * What the item says of its entity, the entity being the only thing the
     * timeline knows of it:
     *
     *   { title, meta, icon, tone, state, text, markdown, links, actions, class }
     *
     * `tone` a state or a `cat-*` colour, `state` the timeline's (`done`,
     * `current`, `unknown`, `muted` for what no longer holds — replaced,
     * withdrawn). `markdown` is drawn as prose, nothing in it let through to
     * run (MarkdownHelper). `links` are markers leading elsewhere —
     * `{ label, icon, tone, href }` —, `actions` what is done to it, the
     * items of a menu (ActionItemHelper): opened in a modal, posted with the
     * page's token, asked first.
     */
    getTimelineItem(entity) {
      return {
        title: entity?.title ?? entity?.name ?? '',
        meta: null,
        icon: null,
        tone: null,
        state: null,
        text: null,
        markdown: null,
        links: [],
        actions: [],
        class: null
      };
    },

    itemClasses(item) {
      return [
        'timeline--item',
        item.state ? `is-${item.state}` : null,
        item.tone ? `timeline--item--${item.tone}` : null,
        item.class
      ];
    },

    iconHtml(icon) {
      return this.app.getServiceOrFail('icon').icon(icon);
    },

    runAction(action) {
      actionItemRun(this.app, action);
    },

    getStateNamespace() {
      return 'timeline';
    },

    getCollectionQuery() {
      return this.getCollectionQueryFromBar();
    },

    transCollection(key, args = {}) {
      return this.trans(`${T}${key}`, args);
    }
  }
};
</script>
