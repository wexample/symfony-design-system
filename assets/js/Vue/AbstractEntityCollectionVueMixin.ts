import AbstractEntityManipulatorVueMixin from './AbstractEntityManipulatorVueMixin';
import EventsService from '@wexample/symfony-loader/js/Services/EventsService';
import LiveUpdatesService from '@wexample/symfony-loader/js/Services/LiveUpdatesService';
import PollingService from '@wexample/symfony-loader/js/Services/PollingService';
import { reconcileEntityCollection } from '@wexample/js-api-entity/Helper/ApiEntityCollectionHelper';
import { visibilityWait } from '@wexample/symfony-loader/js/Helper/VisibilityHelper';
import type AbstractApiEntity from '@wexample/js-api-entity/Common/AbstractApiEntity';

const AbstractEntityCollectionVueMixin = {
  mixins: [AbstractEntityManipulatorVueMixin],

  props: {
    // Its first read once it is seen: a dashboard's tables below the fold, in
    // a closed tab, compute nothing until they are looked at.
    lazy: {
      type: Boolean,
      default: false,
    },
  },

  data() {
    return {
      entities: [],
      collectionRefreshHandlers: [],
      isLoading: false,
      isLoadingOlder: false,
      isLoadingNewer: false,
      page: 0,
      // Null fetches the collection in a single request: a list that holds no
      // more than the eye does has nothing to page through.
      pageLength: null,
      compactPagination: false,
      // bottom, top or both.
      paginationPosition: 'bottom',
      // Read backwards, which page is the topmost one displayed. Null until the
      // first read, since that is what says how many pages there are.
      oldestLoadedPage: null,
      // And which one was the last when it was last read: the collection grown
      // since, others may have come after it.
      newestLoadedPage: null,
      // Read as it grows, how many pages are held from the first one on.
      appendedPagesCount: 1,
      pagination: null,
      // What keeps the collection true after the first read. A collection may
      // declare none, one or several of the three: they are not alternatives,
      // they are what happens to be available where it stands.
      liveConnection: null,
      polling: null,
      // One reading at a time: a burst of live events folds into the reading
      // under way plus one more, instead of a request per event racing each
      // other — the last response to resolve is not always the freshest.
      refreshUnderWay: false,
      refreshAskedAgain: false,
    };
  },

  computed: {
    hasOlderEntities() {
      return this.oldestLoadedPage !== null && this.oldestLoadedPage > 0;
    },

    hasNewerEntities() {
      return this.appendsPages() && Boolean(this.pagination?.hasMore);
    },

    // How many are not held yet, when the api says how many there are: what
    // a collection's way on says of what is past it (load-more `count`).
    remainingEntitiesCount() {
      const total = Number(this.pagination?.total);

      return Number.isFinite(total) && total > this.entities.length ? total - this.entities.length : null;
    },

    // What the pagination partial needs, whichever shape the collection wears.
    paginationProps() {
      return {
        page: this.pagination?.page,
        pagesCount: this.pagination?.pagesCount,
        hasMore: this.pagination?.hasMore,
        compact: this.compactPagination,
        disabled: this.isLoading,
      };
    },
  },

  mounted() {
    this.stopWaitingToBeSeen = this.lazy
      ? visibilityWait(this.$el, () => this.startCollection())
      : (this.startCollection(), null);
    this.registerCollectionRefreshEvents();
    // The app has to be up before a subscription can be asked for, which is not
    // true of the two others.
    this.runWhenAppReady(() => this.connectToLiveSource());
    this.startCollectionPolling();
  },

  beforeDestroy() {
    this.stopWatchingCollection();
  },

  beforeUnmount() {
    this.stopWatchingCollection();
  },

  methods: {
    getEntitiesFetchParams() {
      return undefined;
    },

    // Its first read: the collection as it stands. One following something
    // — the page's period — starts by following it instead, and reads at
    // each change, the first one included.
    startCollection() {
      this.refreshEntitiesCollection();
    },

    // What the reader asked the collection for — a search, an order — as
    // query parameters, added to those the collection fetches with.
    getCollectionQuery() {
      return {};
    },

    // Null disables pagination: the collection is fetched in a single request.
    getPageLength() {
      return this.pageLength;
    },

    hasPaginationAt(position) {
      return Boolean(this.pagination)
        && (this.paginationPosition === position || this.paginationPosition === 'both');
    },

    // A collection read backwards opens on its last page and grows upwards, so
    // "more" means older. The order the api answers in does not change: what
    // changes is where the reading starts and which way it walks.
    startsAtLastPage() {
      return false;
    },

    // A collection that grows downwards as it is read — a wall scrolled
    // through — rather than turning its pages: each page is added under the
    // ones held, and reading the collection again reads all of them.
    appendsPages() {
      return false;
    },

    getEntityKey(entity) {
      return entity?.id ?? entity?.secureId ?? entity;
    },

    // Two reads can overlap when the collection grew in between: what is already
    // held wins, and only the unknown is kept.
    filterUnknownEntities(items) {
      const known = new Set(this.entities.map((entity) => this.getEntityKey(entity)));

      return items.filter((entity) => !known.has(this.getEntityKey(entity)));
    },

    async fetchEntitiesPage(page) {
      const length = this.getPageLength();
      const params = this.getEntitiesFetchParams() ?? {};

      return this.getEntityRepository().fetchListPaginated({
        ...params,
        query: { ...(params.query ?? {}), ...this.getCollectionQuery() },
        // A zero length is how the api is told to drop its own limit. Saying
        // nothing would leave the server's default in force, and a collection
        // that believes it holds everything would silently hold a first page.
        ...(length ? { page, length } : { length: 0 }),
      });
    },

    // A silent refresh is one the reader did not ask for — live, polling, an
    // app event. It patches the collection without the loading state: rows are
    // reconciled by identity, so the held instances stay and only what changed
    // is redrawn. Loud refreshes are the reader's own moves: first load,
    // pagination.
    async refreshEntitiesCollection(options = {}) {
      if (this.refreshUnderWay) {
        this.refreshAskedAgain = true;

        return;
      }

      this.refreshUnderWay = true;
      try {
        do {
          this.refreshAskedAgain = false;
          await this.readEntitiesCollection(options);
        } while (this.refreshAskedAgain);
      } finally {
        this.refreshUnderWay = false;
      }
    },

    // The collection read again from nothing, as when first shown: what it
    // held is dropped rather than merged — rows deleted on the server leave,
    // which a refresh of a collection read backwards keeps (receiveLastPage).
    async reloadEntitiesCollection() {
      this.entities = [];
      this.oldestLoadedPage = null;
      this.newestLoadedPage = null;
      this.appendedPagesCount = 1;
      this.pagination = null;

      await this.refreshEntitiesCollection();
    },

    async readEntitiesCollection({ silent = false } = {}) {
      const reversed = this.startsAtLastPage();

      if (!silent) {
        this.isLoading = true;
      }
      try {
        // A negative page is read by the api as counted back from the end, which
        // is the only way to ask for the freshest slice without first asking how
        // many there are.
        const result = reversed
          ? await this.fetchLastPages()
          : await this.fetchHeldEntities();

        this.pagination = result.pagination;

        if (reversed) {
          this.receiveLastPage(result.items, result.pagination.page);
        } else {
          this.entities = reconcileEntityCollection(
            this.entities as AbstractApiEntity[],
            result.items,
            (entity) => this.getEntityKey(entity)
          );
        }
      } finally {
        if (!silent) {
          this.isLoading = false;
        }
      }

      if (!reversed) {
        await this.clampPageToAvailableResults();
      }
    },

    // The last page, and before it what the one last read was given since and
    // the pages begun between: only the last one asked for, the rows that
    // filled the others would be missing for good.
    async fetchLastPages() {
      const result = await this.fetchEntitiesPage(-1);
      const last = result.pagination.page;
      const missed = [];

      for (let page = this.newestLoadedPage ?? last; page < last; page++) {
        missed.push(...(await this.fetchEntitiesPage(page)).items);
      }

      this.newestLoadedPage = last;

      return { ...result, items: [...missed, ...result.items] };
    },

    // Refreshing a collection read backwards must not throw away the pages the
    // reader has scrolled back to: a row the page brings back absorbs its fresh
    // values in place, and only the truly new ones are appended.
    receiveLastPage(items, page) {
      if (this.oldestLoadedPage === null || page < this.oldestLoadedPage) {
        this.oldestLoadedPage = page;
        this.entities = items;

        return;
      }

      const held = new Map<unknown, AbstractApiEntity>(
        this.entities.map((entity: AbstractApiEntity) => [this.getEntityKey(entity), entity])
      );
      const unknown = [];

      for (const item of items as AbstractApiEntity[]) {
        const existing = held.get(this.getEntityKey(item));

        if (existing) {
          existing.absorb(item);
        } else {
          unknown.push(item);
        }
      }

      this.entities = [...this.entities, ...unknown];
    },

    // The page being read, or for a collection that grows, every page it
    // holds in one request: the first one made as long as all of them.
    async fetchHeldEntities() {
      const length = this.getPageLength();

      if (!this.appendsPages() || !length || this.appendedPagesCount <= 1) {
        return this.fetchEntitiesPage(this.page);
      }

      const params = this.getEntitiesFetchParams() ?? {};

      return this.getEntityRepository().fetchListPaginated({
        ...params,
        query: { ...(params.query ?? {}), ...this.getCollectionQuery() },
        page: 0,
        length: length * this.appendedPagesCount,
      });
    },

    async loadNewerEntities() {
      if (this.isLoadingNewer || !this.hasNewerEntities) {
        return;
      }

      this.isLoadingNewer = true;
      try {
        const result = await this.fetchEntitiesPage(this.appendedPagesCount);

        this.appendedPagesCount++;
        this.pagination = result.pagination;
        this.entities = [...this.entities, ...this.filterUnknownEntities(result.items)];
      } finally {
        this.isLoadingNewer = false;
      }
    },

    async loadOlderEntities() {
      if (this.isLoadingOlder || !this.hasOlderEntities) {
        return;
      }

      const target = this.oldestLoadedPage - 1;

      this.isLoadingOlder = true;
      try {
        const result = await this.fetchEntitiesPage(target);

        this.oldestLoadedPage = target;
        this.entities = [...this.filterUnknownEntities(result.items), ...this.entities];
      } finally {
        this.isLoadingOlder = false;
      }
    },

    // Deleting the last rows of a page can leave us past the end: fall back to
    // the last page that still holds results.
    async clampPageToAvailableResults() {
      if (this.entities.length || this.page === 0) {
        return;
      }

      const target = Math.max(0, (this.pagination?.pagesCount ?? 1) - 1);

      if (target >= this.page) {
        return;
      }

      this.page = target;
      await this.refreshEntitiesCollection();
    },

    async goToPage(page) {
      const target = Math.max(0, Number(page) || 0);

      if (target === this.page) {
        return;
      }

      this.page = target;

      await this.refreshEntitiesCollection();
    },

    // --- What brings the collection back ---
    //
    // Three ways in, and a collection picks what its situation offers:
    //
    //   - an app event, for a change this page caused itself;
    //   - a live source, where the server has a topic to publish on;
    //   - polling, where it has none, or where a round trip a minute is
    //     cheaper than a subscription held open.
    //
    // All three end in the same call, so nothing downstream knows which one
    // rang.

    getCollectionRefreshEvents() {
      return [];
    },

    /**
     * The entity whose topic this collection listens to, and the event on it
     * worth a redraw:
     *
     *   { entityName: 'process', id: this.processId, event: 'run-changed' }
     *
     * Note whose topic it is: a collection listens to what it is the collection
     * *of* — a process for its runs, a session for its messages — and never to
     * each of its own rows. A row that does not exist yet has no topic, and it
     * is precisely the row that appears which the reader is waiting for.
     *
     * Omit `event` to redraw on anything published there; name several —
     * `event: ['message.save', 'request.event']` — to hear each of them.
     */
    getLiveSource() {
      return null;
    },

    /**
     * Whether a payload of the source's topic is one of the events it listens
     * for: any, when it names none.
     */
    isLiveSourceEvent(source, event) {
      return !source?.event || [].concat(source.event).includes(event);
    },

    async connectToLiveSource() {
      const source = this.getLiveSource();

      if (!source) {
        return;
      }

      this.liveConnection = await this.app
        .getServiceOrFail(LiveUpdatesService)
        .connectToEntity({
          entityName: source.entityName,
          id: source.id,
          owner: this,
          onMessage: (connection, payload) => this.onLiveSourceMessage(payload, source),
        });
    },

    /**
     * The collection is asked for again rather than patched with what arrived:
     * the row just published is also the one whoever caused it already has, and
     * asking again is shorter than telling the two apart. It is also what keeps
     * the server the only one deciding what the collection holds.
     */
    onLiveSourceMessage(payload, source) {
      if (this.isLiveSourceEvent(source, payload?.event)) {
        this.refreshEntitiesCollection({ silent: true });
      }
    },

    // Milliseconds between two readings, or null to ask only when something
    // says to. A collection that polls says how often it is worth it.
    getPollingIntervalMs() {
      return null;
    },

    // Read again through the page's PollingService: not while nobody looks,
    // at once when they look again, further apart while it fails.
    startCollectionPolling() {
      const interval = this.getPollingIntervalMs();

      if (!interval || this.polling) {
        return;
      }

      this.polling = (this.app.getServiceOrFail(PollingService) as PollingService).start({
        owner: this,
        intervalMs: interval,
        read: () => this.refreshEntitiesCollection({ silent: true }),
      });
    },

    stopCollectionPolling() {
      this.polling?.stop();
      this.polling = null;
    },

    stopWatchingCollection() {
      this.stopWaitingToBeSeen?.();
      this.stopWaitingToBeSeen = null;
      this.unregisterCollectionRefreshEvents();
      this.stopCollectionPolling();
      this.liveConnection?.close();
      this.liveConnection = null;
    },

    registerCollectionRefreshEvents() {
      const events = this.getCollectionRefreshEvents();
      if (!events || !events.length) {
        return;
      }

      this.collectionRefreshHandlers = events.map((eventName) => {
        const handler = () => this.refreshEntitiesCollection({ silent: true });
        this.app.getServiceOrFail(EventsService).listen(eventName, handler);
        return { eventName, handler };
      });
    },

    unregisterCollectionRefreshEvents() {
      if (!this.collectionRefreshHandlers || !this.collectionRefreshHandlers.length) {
        return;
      }

      this.collectionRefreshHandlers.forEach(({ eventName, handler }) => {
        this.app.getServiceOrFail(EventsService).forget(eventName, handler);
      });

      this.collectionRefreshHandlers = [];
    },
  },
};

export default AbstractEntityCollectionVueMixin;
