import LiveUpdatesService from '@wexample/symfony-loader/js/Services/LiveUpdatesService';
import RequestActivityService, { RequestActivityServiceEvents } from '@wexample/symfony-loader/js/Services/RequestActivityService';

// What the page exchanges with the server in the background, read from the
// loader and owning nothing: its live connections (LiveUpdatesService's
// registry, js-api-entity's LiveUpdatesConnectionRegistry) — on while one is
// open, flashing as it hears, off while lost —, and its requests on their way
// (RequestActivityService) — on while there is one. A page holds a single live
// stream as a rule: more than one is counted.
const AbstractLiveUpdateStatusVueMixin = {
  data() {
    return {
      liveStatus: {
        total: 0,
        connecting: 0,
        reconnecting: 0,
        open: 0,
        error: 0,
        reconnectStopped: 0,
        hasActiveConnection: false,
      },
      liveReceiving: false,
      liveReceivingTimeout: null,
      liveRegistryUnsubscribe: null,
      requestsPending: 0,
      // Lit a moment at least: a request answered at once is seen all the same.
      requestsLit: false,
      requestsLitTimeout: null,
      requestActivityHandler: null,
    };
  },

  mounted() {
    this.registerLiveStatusListener();
    this.registerRequestActivityListener();
  },

  beforeUnmount() {
    this.unregisterLiveStatusListener();
    this.unregisterRequestActivityListener();
  },

  computed: {
    liveConnectionState() {
      if (this.liveStatus.reconnecting > 0) {
        return 'offline';
      }

      if (this.liveStatus.open > 0) {
        return 'online';
      }

      if (this.liveStatus.error > 0 || this.liveStatus.reconnectStopped > 0) {
        return 'offline';
      }

      return 'idle';
    },

    liveDotClass() {
      if (this.liveConnectionState === 'offline') {
        return 'is-offline';
      }

      if (this.liveReceiving) {
        return 'is-receiving';
      }

      return this.liveConnectionState === 'online' ? 'is-on' : 'is-idle';
    },

    requestDotClass() {
      return this.requestsLit ? 'is-on' : 'is-idle';
    },

    // Its one stream as a rule: a count only past it.
    liveConnectionsExtra() {
      return this.liveStatus.open > 1 ? this.liveStatus.open : null;
    },

    statusLabel() {
      return [
        this.trans(`@vue::live.${this.liveConnectionState}`, { '%count%': this.liveStatus.open }),
        this.trans(this.requestsPending > 0 ? '@vue::requests.pending' : '@vue::requests.idle', { '%count%': this.requestsPending }),
      ].join(' · ');
    },
  },

  methods: {
    getLiveActivityResetDelay() {
      return 600;
    },

    getRequestsLitDelay() {
      return 300;
    },

    // Feature-detected: an app not running the live updates service simply
    // gets no registry, and its dot stays off.
    getLiveUpdatesRegistry() {
      const service = this.app.services[LiveUpdatesService.serviceName];

      return service ? service.getRegistry() : null;
    },

    registerLiveStatusListener() {
      if (this.liveRegistryUnsubscribe) {
        return;
      }

      const registry = this.getLiveUpdatesRegistry();
      if (!registry) {
        return;
      }

      this.updateLiveStatus(registry.getAggregatedStatus());

      this.liveRegistryUnsubscribe = registry.onEvent((event) => {
        this.updateLiveStatus(event.aggregated);

        if (event.type === 'connection-message') {
          this.flashLiveReceiving();
        }
      });
    },

    unregisterLiveStatusListener() {
      this.liveRegistryUnsubscribe?.();
      this.liveRegistryUnsubscribe = null;
      clearTimeout(this.liveReceivingTimeout);
    },

    registerRequestActivityListener() {
      const service = this.app.services[RequestActivityService.serviceName];
      this.requestsPending = service ? service.getPending() : 0;
      this.requestsLit = this.requestsPending > 0;
      this.requestActivityHandler = (event) => this.updateRequests(event.detail?.pending ?? 0);
      this.app.services.events.listen(RequestActivityServiceEvents.CHANGED, this.requestActivityHandler);
    },

    unregisterRequestActivityListener() {
      if (this.requestActivityHandler) {
        this.app.services.events.forget(RequestActivityServiceEvents.CHANGED, this.requestActivityHandler);
        this.requestActivityHandler = null;
      }
      clearTimeout(this.requestsLitTimeout);
    },

    updateRequests(pending) {
      this.requestsPending = pending;
      clearTimeout(this.requestsLitTimeout);

      if (pending > 0) {
        this.requestsLit = true;

        return;
      }

      this.requestsLitTimeout = setTimeout(() => {
        this.requestsLit = false;
      }, this.getRequestsLitDelay());
    },

    flashLiveReceiving() {
      this.liveReceiving = true;
      clearTimeout(this.liveReceivingTimeout);
      this.liveReceivingTimeout = setTimeout(() => {
        this.liveReceiving = false;
      }, this.getLiveActivityResetDelay());
    },

    updateLiveStatus(status) {
      this.liveStatus = {
        total: status?.total || 0,
        connecting: status?.connecting || 0,
        reconnecting: status?.reconnecting || 0,
        open: status?.open || 0,
        error: status?.error || 0,
        reconnectStopped: status?.reconnectStopped || 0,
        hasActiveConnection: !!status?.hasActiveConnection,
      };
    },
  },
};

export default AbstractLiveUpdateStatusVueMixin;
