<script>
import DataTable from "../../../data-table/data-table.vue";
import Pagination from "../../../pagination/pagination.vue";
import AbstractEntityCollectionVueMixin from "../../../../js/Vue/AbstractEntityCollectionVueMixin";
import AbstractEntityCollectionQueryVueMixin from "../../../../js/Vue/AbstractEntityCollectionQueryVueMixin";
import DateService from "@wexample/symfony-loader/js/Services/DateService";

export default {
  template: "#vue-template-wexample-symfony-design-system-bundle-vue-collection-table-abstract-entity-table",

  // The collection read, and what the reader asks of it — its search, its
  // filters, its order, kept (AbstractEntityCollectionQueryVueMixin).
  mixins: [AbstractEntityCollectionVueMixin, AbstractEntityCollectionQueryVueMixin],

  components: {
    DataTable,
    Pagination
  },

  data() {
    return {
      columns: [],
      showHeader: true,
      // The header stays in view while the rows scroll under it.
      sticky: false,
      // The whole row rather than the width of its columns.
      fill: false,
      // Its columns as wide as what they hold, whatever the room.
      natural: false,
      // Sideways in a frame of its own rather than over what stands beside
      // it — a table in a cell of a grid, another table next to it.
      scroll: false,
      // A cell lit a moment when a refresh changes it: a list read again
      // live — prices, a deployment's worth.
      lightChanges: false,
      // What the table says when the api holds nothing; its own default when null.
      emptyLabel: null,
      // Its pages below at the foot of the page when the rows leave room
      // above it, rather than right under a short list.
      pagesAtFoot: false,
      // Set to null to fetch the whole collection in a single request.
      pageLength: 10,
      // Rows set in runs under a heading — a family's strategies —: the
      // heading of each entity (`groupBy(entity)`), drawn where it changes
      // and again at the head of a page. The api orders the runs first
      // (`groupSort`, a sortable name the order the reader asks is put
      // after), so a run holds together across pages and the count and the
      // pages stay the api's.
      groupBy: null,
      groupSort: null,
      // Rows ticked, and what is done to them from the bar — posted with the
      // ticked keys, as a twig table does (`bulkActions`, data-table's).
      selectable: false,
      bulkActions: [],
      bulkActionsMode: 'buttons'
    };
  },

  computed: {
    // The entities of the page, a heading before each run of them.
    tableRows() {
      if (typeof this.groupBy !== 'function') {
        return this.entities;
      }

      const rows = [];
      let current;
      this.entities.forEach((entity, index) => {
        const group = this.groupBy(entity);
        if (index === 0 || group !== current) {
          rows.push({ group });
          current = group;
        }
        rows.push(entity);
      });

      return rows;
    }
  },

  created() {
    this.columns = this.processColumns(this.getColumnsConfiguration());
  },

  methods: {
    // `format` is one of the names the PHP and JavaScript date services share,
    // so a column reads the same whichever side rendered it.
    cellFormatterDate(value, format) {
      return this.app.getService(DateService).format(value, format);
    },

    cellFormatterDateTime(value) {
      return this.cellFormatterDate(value, 'date_time');
    },

    cellFormatterDateTimeFull(value) {
      return this.cellFormatterDate(value, 'date_time_full');
    },

    cellFormatterDateOnly(value) {
      return this.cellFormatterDate(value, 'date');
    },

    cellFormatterDateShort(value) {
      return this.cellFormatterDate(value, 'date_short');
    },

    cellFormatterMonthYear(value) {
      return this.cellFormatterDate(value, 'month_year');
    },

    cellFormatterRelative(value) {
      return this.cellFormatterDate(value, 'relative');
    },

    // A row's key: its entity's, or its heading's.
    getTableRowKey(row) {
      return row && row.group !== undefined && !row.id ? `group:${row.group}` : this.getEntityKey(row);
    },

    getEntityValue(entity, propertyPath) {
      if (!entity || !propertyPath) {
        return '';
      }

      const parts = propertyPath.split('.');
      let value = entity;

      for (const part of parts) {
        if (value === null || value === undefined) {
          return '';
        }
        value = value[part];
      }

      return value ?? '';
    },

    getEntityName() {
      return this.getEntityClass?.()?.entityName ?? null;
    },

    getColumnLabel(columnKey) {
      if (columnKey === false) {
        return '';
      }

      const entityName = this.getEntityName();
      if (entityName) {
        return this.trans(`@entity.${entityName}::field.${columnKey}`);
      }

      return this.trans(`@vue::table.column.${columnKey}.title`);
    },

    processColumns(rawColumns) {
      if (!rawColumns || !Array.isArray(rawColumns)) {
        return [];
      }

      return rawColumns.map((column) => {
        if (typeof column === 'string') {
          return {
            key: column,
            label: this.getColumnLabel(column)
          };
        }

        if (
          typeof column === 'object' &&
          column.key &&
          (column.label === undefined || column.label === null)
        ) {
          return {
            ...column,
            label: this.getColumnLabel(column.key)
          };
        }

        return column;
      });
    },

    getColumnsConfiguration() {
      return [];
    },

    getStateNamespace() {
      return 'table';
    },

    // Its runs first when it groups its rows (`groupSort`), then the order
    // the reader asks.
    getCollectionSort() {
      const asked = AbstractEntityCollectionQueryVueMixin.methods.getCollectionSort.call(this);

      return this.groupBy && this.groupSort
        ? [this.groupSort, asked].filter(Boolean).join(',')
        : asked;
    },

    getCollectionQuery() {
      return this.getCollectionQueryFromBar();
    }
  }
};
</script>
