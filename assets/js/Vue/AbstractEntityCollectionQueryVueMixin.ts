import { sortToQuery } from '../Helper/SortHelper';
import { uiStateGet, uiStateSet } from '../Helper/UiStateHelper';

// What a reader asks of an api collection, whatever draws it — a table, a
// timeline —: the words searched, the filters of its bar, the order, the
// page; each change read again from the first page, the whole kept where the
// reader finds it again (`getStateKey()`). Beside AbstractEntityCollectionVueMixin,
// which reads the collection: this one says what to ask it.
export default {
  props: {
    // What the page narrows the collection to, sent along with the query: an
    // establishment, a patient — keys the api declares.
    filters: {
      type: Object,
      default: () => ({})
    }
  },

  data() {
    return {
      // A search box above the rows, its words sent to the api as `search`.
      searchable: false,
      searchPlaceholder: '',
      // How many the api holds in all, above the rows.
      showCount: false,
      // The order the list opens on: { key, direction }. Sent to the api as
      // `sort`, `-key` when it runs down — the api must allow that key.
      defaultSort: null,
      sort: null,
      search: '',
      // Words typed in a row make one request, once the typing pauses.
      searchDelayMs: 300,
      searchTimer: null,
      // Menus in the bar the reader narrows the list with,
      // `{ key, label, options: [{ value, label }], multiple }`: what they
      // hold is sent to the api with the query, under each filter's key.
      barFilters: [],
      barFilterValues: {}
    };
  },

  created() {
    this.restoreCollectionState();
  },

  beforeUnmount() {
    clearTimeout(this.searchTimer);
  },

  methods: {
    // Where the collection's state is kept — its order, its filters, its
    // page —, so the reader finds the list as they left it: a key of the
    // interface's state (`ui_state`, kept in the session), or null to keep
    // nothing.
    getStateKey() {
      return null;
    },

    // The kind of reading the state is kept under, a table's apart from a
    // timeline's of the same key.
    getStateNamespace() {
      return 'collection';
    },

    restoreCollectionState() {
      const key = this.getStateKey();
      if (!key) {
        return;
      }

      const path = `ui.${this.getStateNamespace()}.${key}`;
      const state = uiStateGet(this.app, path, null);
      if (state) {
        this.sort = state.sort ?? this.sort;
        // A filter the kept state does not name — one added since — keeps
        // the collection's default.
        this.barFilterValues = { ...this.barFilterValues, ...(state.filters ?? {}) };
        this.page = state.page ?? this.page;
      }

      this.$watch(
        () => ({ sort: this.sort, filters: this.barFilterValues, page: this.page }),
        (value) => uiStateSet(this.app, path, value),
        { deep: true }
      );
    },

    // The order sent to the api, `-key` when it runs down.
    getCollectionSort() {
      return sortToQuery(this.sort ?? this.defaultSort);
    },

    // The query as the bar says it: the page's filters, the bar's — a filter
    // of several values sent as one, its values joined by commas —, the
    // words searched and the order.
    getCollectionQueryFromBar() {
      const barFilters = Object.fromEntries(Object.entries(this.barFilterValues ?? {})
        .map(([key, value]) => [key, Array.isArray(value) ? value.join(',') : value]));
      const query = { ...this.filters, ...barFilters };
      const sort = this.getCollectionSort();

      if (this.search.trim()) {
        query.search = this.search.trim();
      }

      if (sort) {
        query.sort = sort;
      }

      return query;
    },

    // A new order or a new search reads the list again from its first page:
    // the page the reader was on is not the same page anymore.
    onSortChange(sort) {
      this.sort = sort;
      this.page = 0;
      this.refreshEntitiesCollection();
    },

    onBarFilterValuesChange(values) {
      this.barFilterValues = values;
      this.page = 0;
      this.refreshEntitiesCollection();
    },

    onSearchChange(search) {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => {
        this.search = search;
        this.page = 0;
        this.refreshEntitiesCollection();
      }, search ? this.searchDelayMs : 0);
    }
  }
};
