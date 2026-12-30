<script>
import DateDisplay from '../date-display/date-display.vue';
import Spinner from '../spinner/spinner.vue';
import ButtonTarget from '../button-target/button-target.vue';
import Marker from '../marker/marker.vue';
import Pagination from '../pagination/pagination.vue';
import ProgressBar from '../progress-bar/progress-bar.vue';
import FilePath from '../file-path/file-path.vue';
import FilterBar from '../filter-bar/filter-bar.vue';
import SearchInput from '../search-input/search-input.vue';
import { rippleAgentPress } from '../../js/Helper/RippleHelper';
import { agentTableRows } from '../../js/Helper/AgentTableRowsHelper';
import { agentTableColumnPartName, agentTableRowFind, agentTableRowPartAction, agentTableRowPartKey, agentTableRowText } from '../../js/Helper/AgentTableRowHelper';
import { agentPartActionName } from '@wexample/symfony-loader/js/Helper/AgentPartHelper';
import { confirmAskFor } from '../../js/Helper/ConfirmHelper';
import AgentNavigation from '@wexample/symfony-loader/js/Class/AgentNavigation';
import { agentMatch, agentNormalize } from '@wexample/symfony-loader/js/Helper/AgentMatchHelper';
import { filterMatches, filterTextMatches } from '../../js/Helper/FilterHelper';
import { sortAgentDirection, sortApply, sortAria, sortNext, sortValueAt } from '../../js/Helper/SortHelper';
import { filterSelected } from '../../js/Helper/FilterHelper';
import { rowLinkClick } from '../../js/Helper/RowLinkHelper';
import { actionToken } from '../../js/Helper/ActionItemHelper';
import { sortActionsByRel, relOfActionName } from '../../js/Helper/TableRowActionHelper';
import { numberFormat } from '../../js/Helper/NumberHelper';
import { changedLight, changedWay } from '../../js/Helper/ChangedHelper';
import buildTranslatedBindings from "../../js/Helper/TranslationHelper";
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

const translated = buildTranslatedBindings({
  resolvedEmptyFilteredLabel: [
    'emptyFilteredLabel',
    'WexampleSymfonyDesignSystemBundle.common.system::frontend.table.empty_filtered'
  ],
  resolvedLoadingLabel: [
    'loadingLabel',
    'WexampleSymfonyDesignSystemBundle.common.system::frontend.loading'
  ],
  resolvedEmptyLabel: [
    'emptyLabel',
    'WexampleSymfonyDesignSystemBundle.common.system::frontend.no_data'
  ]
});

export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-data-table-data-table',

  components: {
    ButtonTarget,
    DateDisplay,
    FilePath,
    FilterBar,
    Pagination,
    ProgressBar,
    SearchInput,
    Spinner,
    // Registered as `capsule`: `marker` is an svg element, which vue refuses
    // as a component id and renders as itself — an invisible one.
    Capsule: Marker
  },

  props: {
    rows: {
      type: Array,
      required: true,
      default: () => []
    },
    loading: {
      type: Boolean,
      default: false
    },
    // Names a row across refreshes. With it, a re-read collection patches its
    // rows in place; without it, position is all a row has, and every refresh
    // redraws them all.
    rowKey: {
      type: Function,
      default: null
    },
    // A cell lit a moment when a refresh changes what it says: for a list
    // read again live — prices, a deployment's worth —, not for every list.
    // Only with a `rowKey`.
    lightChanges: {
      type: Boolean,
      default: false
    },
    ...translated.props,
    columns: {
      type: Array,
      default: () => []
    },
    app: {
      type: Object,
      required: true
    },
    showHeader: {
      type: Boolean,
      default: false
    },
    // Each row opening its detail where `target` says — a panel, a modal, an
    // embed: { key } the address in the row, or { href(row) }, or { route,
    // params(row) }, and { target, targetOptions, label }. The link stands in
    // a last column of its own, and a press on the row is a press on it.
    rowLink: {
      type: Object,
      default: null
    },
    // The totals under the rows, one value per column key — handed over by
    // the page, which knows what they are the sum of; the table adds nothing.
    totals: {
      type: Object,
      default: null
    },
    // The header stays in view while the rows scroll under it. The page says
    // how far from the top it stops, through --table-sticky-top.
    sticky: {
      type: Boolean,
      default: false
    },
    // The table scrolls sideways on its own instead of overflowing to what
    // scrolls around it: for a container that does not scroll.
    scroll: {
      type: Boolean,
      default: false
    },
    // The whole row rather than the width of its columns.
    fill: {
      type: Boolean,
      default: false
    },
    // Its columns as wide as what they hold, on one line, whatever the room:
    // the table is never stretched nor squeezed by what holds it, which
    // scrolls it when it is wider.
    natural: {
      type: Boolean,
      default: false
    },
    // One row in two on a faint ground, for wide tables read across.
    striped: {
      type: Boolean,
      default: true
    },
    // The whole row lit under the pointer.
    hover: {
      type: Boolean,
      default: true
    },
    // Rows that can be ticked, a box at the head of each. What names a row in
    // the selection is its key, so a table that selects wants a `rowKey`.
    selectable: {
      type: Boolean,
      default: false
    },
    // The ticked keys, for a parent that holds them (`v-model:selected`).
    // Left null, the table holds them itself.
    selected: {
      type: Array,
      default: null
    },
    // What can be done to the ticked rows: { key, label, icon, href, token,
    // class } — `class` for the one that leads, `button--invert`.
    // One marked `all` acts on every row, ticked or not, and can be pressed
    // with nothing ticked — "fix all" beside "fix selected".
    // One with an href posts them there, as the server table does; every one
    // is also emitted as `bulk-action`, for a parent that acts itself.
    bulkActions: {
      type: Array,
      default: () => []
    },
    // `buttons` when there are few, `select` when there are enough to crowd
    // the bar.
    bulkActionsMode: {
      type: String,
      default: 'buttons'
    },
    // The name the ticked keys are posted under.
    selectionName: {
      type: String,
      default: 'ids[]'
    },
    // How many rows the table holds, at the end of the bar above it.
    showCount: {
      type: Boolean,
      default: false
    },
    // How many there are in all, for a table holding one page of them — the
    // api says it; left null, the table counts the rows it holds.
    total: {
      type: Number,
      default: null
    },
    // A filter bar at the head of the table: [{ key, label, options, multiple }].
    // What it holds comes back through `v-model:filter-values`, for the page to
    // ask its api with — the rows it gets back are already the narrowed ones.
    filters: {
      type: Array,
      default: () => []
    },
    // The filters' values, for a parent that holds them. Left null, the table
    // holds them itself.
    filterValues: {
      type: Object,
      default: null
    },
    // The table narrows the rows it was given itself, reading each row's field
    // of a filter's key: for a list held whole in the page rather than asked
    // for.
    filterRows: {
      type: Boolean,
      default: false
    },
    // Rows shown at once, the others a page turn away. Paged here, on the rows
    // the table was given: a list the server pages hands one page at a time
    // and a pagination of its own. 0 shows them all.
    pageSize: {
      type: Number,
      default: 0
    },
    // Where the pagination stands: bottom, top or both — the same word an
    // entity collection takes.
    paginationPosition: {
      type: String,
      default: 'bottom'
    },
    // The order the list opens on, and comes back to: { key, direction }, the
    // key a column's `sortKey` (or `key`) when it is `sortable`. Its header
    // says so from the start — one always knows what the list is sorted by.
    defaultSort: {
      type: Object,
      default: null
    },
    // The order pressed on a header, for a parent that holds it
    // (`v-model:sort`) — always a state, the default one once the presses come
    // back to it. Left null, the table holds it itself.
    sort: {
      type: Object,
      default: null
    },
    // The table orders the rows it was given itself, all of them before
    // paging: for a list held whole in the page. Left false, it only says what
    // was pressed, for the page to ask its api with — a table holding one page
    // of a list cannot sort the list.
    sortRows: {
      type: Boolean,
      default: false
    },
    // The locale words are compared in; the page's when left empty.
    sortLocale: {
      type: String,
      default: null
    },
    // A search box at the head of the table, narrowing the rows it holds to
    // those whose shown text holds what is typed — case and accents aside —
    // with the filters, before the order and the pages. A column is searched
    // unless it says `searchable: false`; actions, status and date columns
    // never are, their text being an icon, a state or a worded instant.
    searchable: {
      type: Boolean,
      default: false
    },
    // The table narrows the rows it holds with what is typed itself: for a
    // list held whole in the page. Left false, it only says what was typed
    // (`update:search`), for the page to ask its api with — a table holding
    // one page of a list cannot search the list.
    searchRows: {
      type: Boolean,
      default: true
    },
    // What the box says it searches, in place of the generic word.
    searchPlaceholder: {
      type: String,
      default: ''
    },
    // Why the rows could not be read, in place of them, with a way to try
    // again (`retry`): never a blank table.
    error: {
      type: String,
      default: ''
    }
  },

  emits: ['update:selected', 'bulk-action', 'update:filterValues', 'update:sort', 'update:search', 'retry'],

  data() {
    return {
      ownSelected: [],
      bulkActionIndex: '',
      ownFilterValues: {},
      ownSort: null,
      search: '',
      // Said to a screen reader once a header is pressed, not on load.
      statusMessage: '',
      page: 0,
    };
  },

  computed: {
    ...translated.computed,

    resolvedFilterValues() {
      return this.filterValues ?? this.ownFilterValues;
    },

    resolvedSort() {
      return this.sort ?? this.ownSort ?? this.defaultSort;
    },

    // What each cell says, by row and column key — only where rows keep a
    // key across refreshes (`rowKey`): by position, a row moving would read
    // as every cell changing.
    cellSnapshot() {
      const snapshot = new Map();
      if (!this.lightChanges || !this.rowKey) {
        return snapshot;
      }

      (this.rows || []).forEach((row) => {
        if (this.isGroupRow(row)) {
          return;
        }
        this.columns.forEach((column, columnIndex) => {
          if (['actions', 'select'].includes(column?.cell)) {
            return;
          }
          const value = this.getCellValue(row, column);
          snapshot.set(
            `${this.getRowKey(row)}\u0000${this.getColumnKey(column, columnIndex)}`,
            value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value ?? '')
          );
        });
      });

      return snapshot;
    },

    // The rows the table works on: all it was given, or those passing its
    // filters when it narrows them itself, in its own order when it sorts them
    // — the whole list, so that the pages cut it after.
    shownRows() {
      let rows = this.rows || [];

      if (this.filterRows && this.hasFilterValues()) {
        rows = this.dropEmptyGroups(rows.filter((row) => this.isGroupRow(row) || filterMatches(row, this.resolvedFilterValues)));
      }

      if (this.searchable && this.searchRows && this.search.trim()) {
        rows = this.dropEmptyGroups(rows.filter((row) => this.isGroupRow(row) || this.rowMatchesSearch(row)));
      }

      if (!this.sortRows || !this.resolvedSort) {
        return rows;
      }

      const column = this.columns.find((entry) => this.isColumnSortable(entry)
        && this.getColumnSortKey(entry) === this.resolvedSort.key);

      return sortApply(rows, this.resolvedSort, {
        locale: this.resolvedSortLocale,
        value: (row, key) => (typeof column?.sortValue === 'function' ? column.sortValue(row) : sortValueAt(row, key)),
        isFixed: (row) => this.isGroupRow(row)
      });
    },

    // Server locales write `fr_FR`, Intl wants `fr-FR`.
    resolvedSortLocale() {
      return this.sortLocale
        || this.app?.layout?.vars?.locale
        || (typeof document !== 'undefined' ? document.documentElement.lang : '')
        || null;
    },

    // Where a row's key comes from when the table is given no `rowKey`: its
    // place among the rows it was given, which neither a filter nor an order
    // moves.
    rowIndexes() {
      return new Map((this.rows || []).map((row, index) => [row, index]));
    },

    hasBar() {
      return this.searchable || this.hasBulkActions || this.showCount || this.filters.length > 0;
    },

    searchedColumns() {
      return this.columns.filter((column) => typeof column === 'string' || (
        column?.searchable !== false
        && !this.hasCellActions(column)
        && !['status', 'progress', 'date', 'html'].includes(column?.cell)
      ));
    },

    pagesCount() {
      return this.pageSize > 0 ? Math.max(1, Math.ceil(this.shownRows.length / this.pageSize)) : 0;
    },

    pageOffset() {
      return this.pageSize > 0 ? this.page * this.pageSize : 0;
    },

    // The rows on screen: all of them, or the current page.
    visibleRows() {
      const rows = this.shownRows;

      return this.pageSize > 0 ? rows.slice(this.pageOffset, this.pageOffset + this.pageSize) : rows;
    },

    selectedKeys() {
      return this.selected ?? this.ownSelected;
    },

    selectableKeys() {
      return this.shownRows
        .filter((row) => !this.isGroupRow(row))
        .map((row) => this.getRowKey(row));
    },

    totalCount() {
      return this.total ?? this.shownRows.filter((row) => !this.isGroupRow(row)).length;
    },

    selectedCount() {
      return this.selectedKeys.length;
    },

    allSelected() {
      return this.selectableKeys.length > 0 && this.selectedCount === this.selectableKeys.length;
    },

    someSelected() {
      return this.selectedCount > 0 && !this.allSelected;
    },

    hasBulkActions() {
      return this.selectable && this.bulkActions.length > 0;
    }
  },

  created() {
    // The elements the template hands over as it draws them (`setEl`, a
    // function ref each), by what they are and their key: reached by
    // whatever points at one or presses it, never searched for in the
    // markup. Not reactive: nothing is drawn from it.
    this.els = {
      headers: new Map(),
      sorts: new Map(),
      rows: new Map(),
      cells: new Map(),
      actions: new Map(),
      submits: new Map(),
      links: new Map(),
      opens: new Map()
    };
  },

  watch: {
    // A refresh that changes what a cell says lights it a moment, in the tone
    // of the way a figure went: what moves is seen without being looked for.
    // The first rows light nothing — nothing has moved yet.
    cellSnapshot(next, previous) {
      if (!previous || !previous.size) {
        return;
      }

      const changed = [];
      next.forEach((text, key) => {
        if (previous.has(key) && previous.get(key) !== text) {
          changed.push([key, changedWay(previous.get(key), text)]);
        }
      });

      if (!changed.length) {
        return;
      }

      // Lit once the rows say it: the cell itself, the light its own — no
      // state kept here, nothing left lit by a refresh coming too soon.
      this.$nextTick(() => {
        changed.forEach(([key, way]) => {
          const [rowKey, columnKey] = key.split('\u0000');
          const cell = this.getEl('cells', [rowKey, columnKey]);

          if (cell) {
            changedLight(cell, way);
          }
        });
      });
    },

    // What is no longer on screen cannot be acted on: a refresh, a filter or a
    // page turn drops the keys it took away.
    shownRows() {
      // Fewer rows than before can leave the page past the last one.
      if (this.pagesCount && this.page > this.pagesCount - 1) {
        this.page = this.pagesCount - 1;
      }

      const present = new Set(this.selectableKeys);
      const kept = this.selectedKeys.filter((key) => present.has(key));

      if (kept.length !== this.selectedKeys.length) {
        this.setSelected(kept);
      }
    }
  },

  methods: {
    // A row carrying only a group is the line between two runs of rows, given
    // a word: it spans the table and names what follows, and leads there when
    // the group has a page of its own (`href`).
    isGroupRow(row) {
      return Boolean(row) && row.group !== undefined;
    },

    isPathCell(column) {
      return column?.cell === 'path';
    },

    // A long text held to `lines` lines (two unless said), whole in its tooltip.
    isClampCell(column) {
      return column?.cell === 'clamp';
    },

    getClampStyle(column) {
      return { '--table-clamp': column?.lines ?? 2 };
    },

    // Where a cell leads when its column names a route: the same `route`,
    // `params` and `target` an action takes, read off the column.
    getCellLink(row, column) {
      if (!column?.route) {
        return null;
      }

      const parameters = typeof column.params === 'function'
        ? column.params(row, column)
        : (column.params ?? {});

      return {
        href: this.app.getServiceOrFail('routing').path(column.route, parameters),
        target: column.target ?? '',
        targetOptions: column.targetOptions ?? {},
      };
    },

    isMarkerCell(column) {
      return column?.cell === 'status';
    },

    // How far a thing got (`cell: 'progress'`): { current, total, type }, the
    // count beside a short bar — none without a total.
    isProgressCell(column) {
      return column?.cell === 'progress';
    },

    getProgress(value) {
      return value && typeof value === 'object' && Number(value.total) > 0 ? value : null;
    },

    // A type name, or { type, count, title, label }: the circle says which
    // state, the count how many of it.
    getMarker(value) {
      if (!value) {
        return null;
      }

      return typeof value === 'object' ? value : { type: value };
    },

    hasBarEnd() {
      return Boolean(this.$slots['bar-end']) || this.hasPaginationAt('top');
    },

    // Paged (`pageSize`), the pages show even when there is one: the reader
    // sees there are no more instead of wondering.
    hasPaginationAt(position) {
      return this.pageSize > 0
        && (this.paginationPosition === position || this.paginationPosition === 'both');
    },

    getEmptyColspan() {
      return (this.columns && this.columns.length ? this.columns.length : 1)
        + (this.selectable ? 1 : 0)
        + (this.rowLink ? 1 : 0);
    },

    transTable(name, args = {}) {
      return this.trans(`WexampleSymfonyDesignSystemBundle.common.system::frontend.table.${name}`, args);
    },

    isRowSelected(row) {
      return this.selectedKeys.includes(this.getRowKey(row));
    },

    // Narrowed differently, the list starts again from its first page.
    setFilterValues(values) {
      this.ownFilterValues = values;
      this.page = 0;
      this.$emit('update:filterValues', values);
      this.logAgentEvent(`Changed the filters of the table`, { key: 'filters', detail: values });
    },

    // Sortable only when the column says so: an actions, a selection or a
    // computed status column has no order of its own.
    isColumnSortable(column) {
      return typeof column === 'object' && column?.sortable === true;
    },

    // What the column is sorted on, which is not always what it shows: a date
    // shown worded sorts on its value, a name shown "First Last" on the last.
    getColumnSortKey(column) {
      return column?.sortKey ?? this.getColumnKey(column);
    },

    isColumnSorted(column) {
      return this.isColumnSortable(column) && this.resolvedSort?.key === this.getColumnSortKey(column);
    },

    getSortAria(column) {
      return this.isColumnSortable(column) ? sortAria(this.resolvedSort, this.getColumnSortKey(column)) : null;
    },

    getSortIcon(column) {
      return {
        ascending: 'ph:bold/caret-up',
        descending: 'ph:bold/caret-down'
      }[this.getSortAria(column)] ?? 'ph:bold/caret-up-down';
    },

    // Ascending, descending, then back to the default order. Sorted
    // differently, the list starts again from its first page; the ticked rows
    // stay ticked, being named by their key and not their place.
    toggleSort(column) {
      this.applySort(sortNext(this.resolvedSort, this.getColumnSortKey(column), this.defaultSort));
    },

    // The order in force from here on — null for the default one —, said out
    // loud and handed to whoever holds the rows.
    applySort(next) {
      const sorted = next && this.columns.find((entry) => this.isColumnSortable(entry)
        && this.getColumnSortKey(entry) === next.key);

      this.ownSort = next;
      this.page = 0;
      this.statusMessage = next
        ? this.transTable(`sorted_${next.direction}`, { '%column%': sorted ? this.getColumnLabel(sorted) : next.key })
        : this.transTable('sort_reset');
      this.$emit('update:sort', next);
      this.logAgentEvent(next
        ? `Sorted the table by "${sorted ? this.getColumnLabel(sorted) : next.key}" ${next.direction}`
        : `Reset the order of the table`, { key: 'sort', detail: next ?? undefined });
    },

    setSelected(keys) {
      this.ownSelected = keys;
      this.$emit('update:selected', keys);
    },

    toggleRow(row, checked) {
      const key = this.getRowKey(row);
      const others = this.selectedKeys.filter((selected) => selected !== key);

      this.setSelected(checked ? [...others, key] : others);
    },

    toggleAll(checked) {
      this.setSelected(checked ? [...this.selectableKeys] : []);
    },

    canRunBulkAction(action) {
      return Boolean(action) && (action.all || this.selectedCount > 0);
    },

    applyBulkSelect() {
      const action = this.bulkActions[this.bulkActionIndex];

      if (action) {
        this.runBulkAction(action);
      }
    },

    // Told to the parent in any case; posted too when the action has an
    // address, the way the server table posts it.
    runBulkAction(action) {
      const keys = action.all ? [...this.selectableKeys] : [...this.selectedKeys];

      this.$emit('bulk-action', {
        action,
        keys,
        rows: this.shownRows.filter((row) => !this.isGroupRow(row) && keys.includes(this.getRowKey(row)))
      });

      if (!action.href) {
        return;
      }

      const form = document.createElement('form');
      form.method = 'post';
      form.action = action.href;

      const fields = keys.map((key) => [this.selectionName, key]);
      const token = actionToken(this.app, action.token);
      if (token) {
        fields.push(['_token', token]);
      }

      fields.forEach(([name, value]) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = String(value);
        form.appendChild(input);
      });

      document.body.appendChild(form);
      form.submit();
    },
    hasRows() {
      return this.shownRows.length > 0;
    },

    // Nothing to show because the filters leave nothing, which is not the
    // same as nothing at all: the way out is to loosen them.
    // Nothing because of the filters or the search, and the way out of them.
    isFilteredEmpty() {
      return !this.hasRows() && (
        (this.searchable && this.search.trim() !== '')
        || this.hasFilterValues()
      );
    },

    hasFilterValues() {
      return this.filters.some((filter) => filterSelected(this.resolvedFilterValues, filter.key).length > 0);
    },

    clearFilters() {
      if (this.search !== '') {
        this.search = '';
        this.$emit('update:search', '');
      }
      this.setFilterValues({});
    },

    rowMatchesSearch(row) {
      return filterTextMatches(this.search, ...this.searchedColumns.map((column) => String(this.getCellValue(row, column) ?? '')));
    },

    // A group heading with none of its rows left goes too.
    dropEmptyGroups(rows) {
      return rows.filter((row, index) => !this.isGroupRow(row)
        || (index + 1 < rows.length && !this.isGroupRow(rows[index + 1])));
    },

    // Searched differently, the list starts again from its first page, and
    // says how much it found.
    onSearchInput(value) {
      this.search = value;
      this.page = 0;
      this.$emit('update:search', this.search);
      this.logAgentEvent(this.search.trim()
        ? `Searched "${this.search.trim()}" in the table`
        : `Cleared the search of the table`, { key: 'search' });

      // What the api finds is not known yet: the page says it once it is.
      if (!this.searchRows) {
        return;
      }

      this.statusMessage = this.search.trim()
        ? this.transTable('results', { '%count%': this.shownRows.filter((row) => !this.isGroupRow(row)).length })
        : '';
    },

    getRowKey(row) {
      return this.rowKey ? this.rowKey(row) : this.rowIndexes.get(row);
    },
    // A row is pressed as a link only when the table says where rows lead
    // (`rowLink`): its actions stay buttons of their own, so every table
    // answers a press on a row the same way.
    isRowLink(row) {
      return !this.isGroupRow(row) && Boolean(this.getRowLink(row));
    },

    // Where a row leads under `rowLink`, or null for a row with no address.
    getRowLink(row) {
      const link = this.rowLink;

      if (!link || this.isGroupRow(row)) {
        return null;
      }

      let href = typeof link.href === 'function'
        ? link.href(row)
        : (row?.[link.key ?? 'href'] ?? null);

      if (!href && link.route) {
        const parameters = typeof link.params === 'function' ? link.params(row) : (link.params ?? {});
        href = this.app.getServiceOrFail('routing').path(link.route, parameters);
      }

      return href ? {
        href,
        target: link.target ?? '',
        targetOptions: link.targetOptions ?? {},
        label: link.label || this.transTable('open'),
      } : null;
    },

    onRowClick(event) {
      rowLinkClick(event);
    },

    hasCellActions(column) {
      return column?.cell === 'actions'
        || Boolean(column?.action || (Array.isArray(column?.actions) && column.actions.length));
    },

    getCellActions(row, column) {
      // An actions cell whose column declares none reads them off the row,
      // ready made — the server table's contract: { href, icon, label, method,
      // token, target, target_options, confirm }, the addresses already resolved.
      if (column?.cell === 'actions' && !column.actions && !column.action) {
        const own = row?.[this.getColumnKey(column)];

        return sortActionsByRel((Array.isArray(own) ? own : []).map((action) => ({
          href: action.href ?? '',
          target: action.target ?? '',
          targetOptions: action.targetOptions ?? action.target_options ?? {},
          method: String(action.method ?? 'get').toLowerCase(),
          token: actionToken(this.app, action.token),
          label: action.label,
          icon: action.icon ?? '',
          // What it asks before it goes ({ title, message, accept }).
          confirm: action.confirm ?? null,
          // What it is to the row — open, edit, delete (TableRowActionHelper).
          rel: action.rel ?? null,
          // A script's, rows handed by a vue rather than a server: what is
          // done to this row instead of leading anywhere.
          handler: typeof action.handler === 'function' ? () => action.handler(row) : null,
        })).filter((entry) => entry.icon));
      }

      // An action saying `when` is offered by the rows it holds for only —
      // closing what is open —, the others drawing none.
      const actions = (column?.actions
          ? (Array.isArray(column.actions) ? column.actions : [column.actions])
          : (column?.action ? [column.action] : []))
        .filter((action) => typeof action !== 'object' || typeof action?.when !== 'function' || action.when(row, column));

      if (!actions.length) {
        return [];
      }

      const routingService = this.app.getServiceOrFail('routing');
      const defaultIcons = {
        show: 'ph:bold/eye',
        edit: 'ph:bold/pencil-simple',
      };

      return sortActionsByRel(actions.map((action) => {
        const actionName = typeof action === 'string'
            ? action
            : (action?.name || action?.action);

        const iconName = typeof action === 'object'
            ? (action.icon || defaultIcons[actionName])
            : defaultIcons[actionName];

        const route = typeof action === 'object'
            ? action.route
            : undefined;

        const routeName = route || (column?.routePrefix && actionName
            ? `${column.routePrefix}_${actionName}`
            : undefined);

        const params = typeof action === 'object' && action.params !== undefined
            ? action.params
            : column?.params;

        const parameters = typeof params === 'function'
            ? params(row, column, action)
            : (params ?? {});

        const href = routeName
            ? routingService.path(routeName, parameters)
            : '';

        const target = typeof action === 'object' && action.target !== undefined
            ? action.target
            : column?.target;

        const targetOptions = typeof action === 'object' && action.targetOptions !== undefined
            ? action.targetOptions
            : column?.targetOptions;

        const method = typeof action === 'object' && action.method
            ? String(action.method).toLowerCase()
            : 'get';

        return {
          href,
          target: target ?? '',
          targetOptions: targetOptions ?? {},
          method,
          token: actionToken(this.app, typeof action === 'object' ? action.token : undefined),
          label: typeof action === 'object'
            ? (typeof action.label === 'function' ? action.label(row, column) : action.label)
            : undefined,
          icon: iconName ?? '',
          // Worded for the row when given as a function of it — the market
          // a position closes on.
          confirm: typeof action === 'object'
            ? ((typeof action.confirm === 'function' ? action.confirm(row, column) : action.confirm) ?? null)
            : null,
          // What a script does with the row instead of leading anywhere — a
          // run asked for this one file —: a button calling it, the row given.
          handler: typeof action === 'object' && typeof action.handler === 'function'
            ? () => action.handler(row, column)
            : null,
          rel: (typeof action === 'object' ? action.rel : null) ?? relOfActionName(actionName),
        };
      }).filter((entry) => entry.icon));
    },

    // An action done by a script, asked first when it says so (`confirm`).
    async runHandler(action, event) {
      if (!(await confirmAskFor(this.app, event.currentTarget))) {
        return;
      }

      action.handler();
    },

    renderIcon(name) {
      return name ? this.app.getServiceOrFail('icon').icon(name) : '';
    },

    // What an agent reads of the table and does to it (`data-table.ai.yml`):
    // its columns, order, rows, and the pieces it points the reader at.
    // Its columns at a glance, in the page's frame (`overview`): what `sort`
    // and `rows` take, never guessed.
    getAgentOverview() {
      return { columns: this.columns.map((column) => String(this.getColumnLabel(column) ?? '').trim()).filter(Boolean) };
    },

    getAgentState() {
      const sort = this.resolvedSort;

      return {
        total: this.totalCount,
        rowsShown: this.visibleRows.filter((row) => !this.isGroupRow(row)).length,
        page: this.pageSize > 0 ? this.page + 1 : undefined,
        pages: this.pageSize > 0 ? this.pagesCount : undefined,
        columns: this.columns.map((column, index) => ({
          key: this.getColumnKey(column, index),
          label: this.getColumnLabel(column),
          sortable: this.isColumnSortable(column)
        })),
        sort: sort ? { column: sort.key, direction: sort.direction } : null,
        search: this.searchable ? this.search : undefined,
        filters: this.filters.length ? this.resolvedFilterValues : undefined
      };
    },

    getAgentActions() {
      return {
        sort: async ({ column, direction: asked }) => {
          const target = this.findAgentColumn(column);
          const direction = sortAgentDirection(asked);

          if (!this.isColumnSortable(target)) {
            throw new AgentToolError('column_not_sortable', { column });
          }

          await rippleAgentPress(this.app, this.getEl('sorts', this.columnElKey(target)));

          if (direction === 'asc' || direction === 'desc') {
            this.applySort({ key: this.getColumnSortKey(target), direction });
          } else {
            this.toggleSort(target);
          }

          // Answered once whoever holds the rows took the order.
          await this.$nextTick();

          return this.getAgentState().sort;
        },
        reset_sort: async () => {
          this.applySort(this.defaultSort ?? null);
          await this.$nextTick();

          return this.getAgentState().sort;
        },
        // What each row holds, by column: the data — never its actions' cell,
        // links and their tokens, read and run through row_actions.
        rows: ({ where } = {}) => agentTableRows(
          this.agentRows(),
          where,
          (column) => {
            const found = this.findAgentColumn(column);

            return this.agentColumnName(found, this.columns.indexOf(found));
          },
          { total: this.totalCount, page: this.page + 1, pages: this.pageSize > 0 ? this.pagesCount : 1 }
        ),
        point_row: (args, context) => this.pointAt([this.findRowElement(this.getRowKey(this.findAgentRow(args.row)))], context),
        point_cell: (args, context) => this.pointAt(
          [this.getEl('cells', [this.getRowKey(this.findAgentRow(args.row)), this.columnElKey(this.findAgentColumn(args.column))])],
          context
        ),
        point_column: (args, context) => {
          const key = this.columnElKey(this.findAgentColumn(args.column));

          // Its header, then its cell in each row shown.
          return this.pointAt([
            this.getEl('headers', key),
            ...this.visibleRows.filter((row) => !this.isGroupRow(row)).map((row) => this.getEl('cells', [this.getRowKey(row), key]))
          ].filter(Boolean), context);
        },
        clear_filters: async () => {
          this.clearFilters();
          await this.$nextTick();

          return { search: this.search, filters: this.resolvedFilterValues };
        },
        row_actions: ({ row }) => this.readRowActions(this.findAgentRow(row)).map(({ action, name, kind }) => ({
          action: name,
          ...(kind === 'post' ? { posts: true } : {}),
          ...(action.confirm ? { confirms: true } : {}),
          ...(action.target ? { opens: action.target } : {}),
          ...(action.href && !action.target && kind !== 'post' ? { leaves: true } : {})
        })),
        run_row_action: async ({ row, action }) => this.runRowAction(this.findAgentRow(row), action)
      };
    },

    // The row of the rows shown, by the key `rows` returned.
    // The rows shown, as an agent reads them: each by its key, its words by
    // column, and what may be done to it by name — run_row_action takes
    // them as they are.
    agentRows() {
      return this.visibleRows
        .filter((row) => !this.isGroupRow(row))
        .map((row) => {
          const actions = this.readRowActions(row).filter((entry) => entry.kind !== 'none').map((entry) => entry.name);

          return {
            row: String(this.getRowKey(row)),
            ...Object.fromEntries(this.columns
              .map((column, index) => [column, index])
              .filter(([column]) => !['actions', 'select'].includes(column?.cell))
              .map(([column, index]) => [this.agentColumnName(column, index), this.readCellText(row, column)])),
            ...(actions.length ? { actions } : {})
          };
        });
    },

    // A column as an agent reads it: by the words its header shows — what
    // the user calls it —, by its key when it shows none.
    agentColumnName(column, index) {
      return String(this.getColumnLabel(column) ?? '').trim() || this.getColumnKey(column, index);
    },

    // What it shows to be read (find_text): its rows, each acted on by its own id.
    getAgentText() {
      return agentTableRowText(this.agentRows());
    },

    // A row acted on by its own id (`table/row:<key>`): its action pressed.
    getAgentPartAction(part, action) {
      return agentTableRowPartAction(part, action);
    },

    // Where a row stands, for `show`, null for one not shown; a column, by
    // its header.
    getAgentPartElement(part) {
      const column = agentTableColumnPartName(part);

      if (column !== null) {
        return this.findColumnHeader(this.findAgentColumn(column));
      }

      const key = agentTableRowPartKey(part);

      return key === null ? null : this.getEl('rows', key);
    },

    // A row as an agent asks for it: its key, or the words of its cells
    // (`{ search }`) — AgentTableRowHelper.
    findAgentRow(asked) {
      const key = agentTableRowFind(this.agentRows(), asked);

      return this.visibleRows.find((entry) => !this.isGroupRow(entry) && String(this.getRowKey(entry)) === key);
    },

    // What may be done to a row: the actions of its action columns, each with
    // the element pressing it, and the row's own link, named `open`.
    readRowActions(row) {
      const rowKey = this.getRowKey(row);
      const read = [];

      // A row not drawn — of a list longer than what is shown — offers nothing.
      if (!this.getEl('rows', rowKey)) {
        return read;
      }

      this.columns.forEach((column, columnIndex) => {
        if (!this.hasCellActions(column)) {
          return;
        }

        const columnKey = this.getColumnKey(column, columnIndex);

        this.getCellActions(row, column).forEach((action, index) => {
          read.push({
            action,
            name: action.label || `${columnKey}:${index}`,
            kind: action.handler ? 'handler' : (action.method === 'post' && action.href ? 'post' : (action.href ? 'link' : 'none')),
            el: this.getEl('actions', [rowKey, columnKey, index]),
            // A form is posted by its button: what the hand presses.
            pressed: this.getEl('submits', [rowKey, columnKey, index])
          });
        });
      });

      // A cell leading somewhere of its own, that its column names
      // (`linkLabel`): pressed as its link, by what following it does — never
      // by the cell's words. One unnamed is the reader's alone.
      this.columns.forEach((column, columnIndex) => {
        const href = column?.linkLabel ? this.getCellHref(row, column) : '';

        if (href) {
          read.push({
            action: { href, confirm: null },
            name: column.linkLabel,
            kind: 'link',
            el: this.getEl('links', [rowKey, this.getColumnKey(column, columnIndex)])
          });
        }
      });

      const link = this.getRowLink(row);

      if (link) {
        read.push({
          action: { ...link, confirm: null },
          name: link.label,
          kind: 'link',
          el: this.getEl('opens', rowKey)
        });
      }

      return read;
    },

    // Pressed as the reader presses it: a form posted — asked first when it
    // says so —, a link followed or opened where it says, a script run.
    async runRowAction(row, name) {
      const read = this.readRowActions(row);
      const found = read.find((entry) => agentNormalize(entry.name) === agentNormalize(name));

      if (!found || !found.el) {
        // Those a slip off the name asked: named, never pressed in its stead.
        const near = read.map((entry) => entry.name).filter((candidate) => agentMatch(candidate, name)?.near !== undefined);

        throw new AgentToolError('unknown_row_action', { action: name, actions: read.filter((entry) => entry.kind !== 'none').map((entry) => agentPartActionName(entry.name)), ...(near.length ? { near } : {}) });
      }

      const { action, kind, el } = found;
      const pressed = found.pressed ?? el;
      const result = { row: String(this.getRowKey(row)), action: found.name };

      if (kind === 'none') {
        throw new AgentToolError('row_action_inert', { action: found.name });
      }

      await rippleAgentPress(this.app, pressed);

      if (kind === 'post') {
        if (!(await confirmAskFor(this.app, el))) {
          return { ...result, refused: true };
        }

        return new AgentNavigation(() => {
          el.dataset.confirmState = 'confirmed';
          el.requestSubmit(pressed ?? undefined);
          delete el.dataset.confirmState;
        }, result);
      }

      if (kind === 'link' && !action.target) {
        return new AgentNavigation(() => pressed.click(), result);
      }

      pressed.click();

      return { ...result, ...(action.target ? { opened: action.target } : {}) };
    },

    // A column by its key or its label, as the agent read them.
    findAgentColumn(name) {
      const wanted = String(name ?? '').toLowerCase();
      const column = this.columns.find((entry, index) => this.getColumnKey(entry, index).toLowerCase() === wanted
        || String(this.getColumnLabel(entry)).toLowerCase() === wanted);

      if (!column) {
        throw new AgentToolError('unknown_column', { column: name });
      }

      return column;
    },

    findColumnHeader(column) {
      return this.getEl('headers', this.columnElKey(column));
    },

    // The key a column's elements are kept by: the one its header is drawn with.
    columnElKey(column) {
      return this.getColumnKey(column, this.columns.indexOf(column));
    },

    // An element the template handed over (`els`), by its kind and its key —
    // one value, or several: a row and a column for a cell. Null when it is
    // not drawn.
    getEl(kind, key) {
      return this.els[kind].get(this.elKey(key)) ?? null;
    },

    // Kept as the template draws it, let go as it takes it away: a function
    // ref, the element of a component when it is one.
    setEl(kind, key, el) {
      if (el) {
        this.els[kind].set(this.elKey(key), el.$el ?? el);
      } else {
        this.els[kind].delete(this.elKey(key));
      }
    },

    elKey(key) {
      return JSON.stringify([].concat(key).map(String));
    },

    findRowElement(key) {
      const el = this.getEl('rows', key ?? '');

      if (!el) {
        throw new AgentToolError('row_not_shown', { row: key });
      }

      return el;
    },

    // Framed for the agent that asked (AgentToolsService.point).
    pointAt(elements, context) {
      this.app.services.agentTools?.pointer.point(elements, context);

      return { pointed: elements.filter(Boolean).length };
    },

    // A cell's value as text, whatever drew it.
    readCellText(row, column) {
      const value = this.getCellValue(row, column);

      if (value === null || value === undefined) {
        return '';
      }

      if (typeof value === 'object') {
        return value.label ?? value.name ?? value.title ?? JSON.stringify(value);
      }

      const text = String(value);

      return this.isHtmlCell(column) ? text.replace(/<[^>]*>/g, '').trim() : text;
    },

    getCellIcon(row, column) {
      if (!column?.icon) {
        return '';
      }

      const icon = typeof column.icon === 'function'
          ? column.icon(row, column)
          : column.icon;

      if (!icon) {
        return '';
      }

      const iconService = this.app.getServiceOrFail('icon');
      return iconService.icon(icon);
    },

    getColumnKey(column, index) {
      if (typeof column === 'string') {
        return column;
      }

      if (column?.key) {
        return column.key;
      }

      if (column?.action) {
        return `action-${column.action}`;
      }

      if (Array.isArray(column?.actions)) {
        return `actions-${column.actions.join('-')}`;
      }

      return `column-${index}`;
    },

    getColumnLabel(column) {
      if (typeof column === 'string') {
        return this.trans(`@vue::table.column.${column}.title`);
      }

      if (column?.label === false) {
        return '';
      }

      if (column?.label !== undefined && column?.label !== null) {
        return column.label;
      }

      if (column?.key) {
        return this.trans(`@vue::table.column.${column.key}.title`);
      }

      return column?.key ?? '';
    },

    getCellValue(row, column) {
      const key = this.getColumnKey(column);
      if (!row || !key) {
        return '';
      }

      // A dotted key reads into the row (`metadata.state`); its value then
      // formatted as any other's.
      const value = key.includes('.')
        ? (key.split('.').reduce((read, part) => (read === null || read === undefined ? undefined : read[part]), row) ?? '')
        : (row[key] ?? '');

      if (typeof column?.format === 'function') {
        return column.format(value, row, column);
      }

      return value;
    },

    // Where a cell leads when its column says `link`: where the row's action
    // of that `rel` leads — the title opening what the eye opens —, so the
    // two can never part. A list is read in order, the first the row offers
    // winning: `['open', 'edit']`. Null when the row offers none of them.
    getCellRelAction(row, column) {
      if (!column?.link) {
        return null;
      }

      const actions = this.columns
        .filter((entry) => this.hasCellActions(entry))
        .flatMap((entry) => this.getCellActions(row, entry))
        .filter((entry) => entry.href && entry.method !== 'post');

      for (const rel of [].concat(column.link)) {
        const action = actions.find((entry) => entry.rel === rel);

        if (action) {
          return action;
        }
      }

      return null;
    },

    getCellHref(row, column) {
      const href = column?.href;
      if (!href) {
        return '';
      }

      if (typeof href === 'function') {
        return href(row, column);
      }

      if (typeof href === 'string') {
        return href;
      }

      if (typeof href === 'object' && href.route) {
        const parameters =
            typeof href.parameters === 'function'
                ? href.parameters(row, column)
                : href.parameters ?? {};

        const routingService = this.app.getServiceOrFail('routing');
        return routingService.path(href.route, parameters);
      }

      return '';
    },

    isHtmlCell(column) {
      return column?.html === true || column?.cell === 'html';
    },

    // A date the reader is meant to situate rather than read: the cell hands it
    // to the component that owns its own redraw, so "2 min ago" stays true while
    // the page is left open — which a formatted string cannot.
    isDateCell(column) {
      return column?.cell === 'date';
    },

    // An identifier — a reference, an order number —, set in the mono face.
    isCodeCell(column) {
      return column?.cell === 'code';
    },

    // A figure, with its unit after it or bare (`cell: 'number'`).
    isNumberCell(column) {
      return column?.cell === 'number' || !!column?.unit;
    },

    // Below zero, in a column that asks for it: the error tone. A value
    // already worded is no figure, and never negative.
    isNegative(value, column) {
      return !!column?.negative && value !== null && value !== '' && Number(value) < 0;
    },

    // The tone of a figure: below zero where the column says the sign is news
    // (`negative`), either way where the column is a change (`signed`) — up
    // and down.
    getQuantityClass(value, column) {
      const figure = value === null || value === '' ? NaN : Number(value);

      return {
        'table--quantity--negative': this.isNegative(value, column),
        'table--quantity--up': !!column?.signed && figure > 0,
        'table--quantity--down': !!column?.signed && figure < 0
      };
    },

    // A quantity's figure, in the page's locale (`digits` decimals at most);
    // a value already worded — « 124/75 » — as it is. A change says its sign
    // either way (`signed`): + for a rise.
    formatNumber(value, column) {
      const text = numberFormat(value, column?.digits ?? 2, this.sortLocale);

      return column?.signed && value !== null && value !== '' && Number(value) > 0 ? `+${text}` : text;
    },

    // Which way the cell went (`tint: (row) => 'up' | 'down' | null`): its
    // whole ground tinted — a map of results read at a glance.
    getCellTintClass(row, column) {
      const tint = typeof column?.tint === 'function' ? column.tint(row) : null;

      return tint ? `table--cell--tint table--cell--tint-${tint}` : null;
    },

    getDateFormat(column) {
      return column?.dateFormat ?? 'auto';
    },

    getDateTitleFormat(column) {
      return column?.dateTitleFormat ?? 'date_time_full';
    },

    getColumnClass(column) {
      const classes = [];
      if (column?.className) classes.push(column.className);
      // A marker sits in the middle of its column unless told otherwise: a
      // column of capsules reads as one when they line up on their centre.
      const align = column?.align ?? (column?.cell === 'status' ? 'center' : null);
      if (align) classes.push(`table--cell--${align}`);
      // A date, a figure, a code — a column set to the right holds figures —,
      // or what the page says reads whole (`nowrap`): never on two lines.
      if (['date', 'code'].includes(column?.cell) || this.isNumberCell(column) || align === 'right' || column?.nowrap) classes.push('table--cell--nowrap');
      if (column?.width) classes.push(`table--cell--width-${column.width}`);
      if (column?.secondary) classes.push('table--cell--secondary');
      // What is done to the row: as wide as its icons, never more.
      if (column?.cell === 'actions') classes.push('table--cell--actions');
      return classes.length ? classes.join(' ') : undefined;
    }
  }
};
</script>
