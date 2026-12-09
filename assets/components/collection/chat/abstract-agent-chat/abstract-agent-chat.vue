<script>
import AbstractEntityChat from "../abstract-entity-chat/abstract-entity-chat.vue";
import AbstractEntityThread from "../../thread/abstract-entity-thread/abstract-entity-thread.vue";
import AgentToolsService, { EVENT_AGENT_STOP } from "@wexample/symfony-loader/js/Services/AgentToolsService";
import ErrorService from "@wexample/symfony-loader/js/Services/ErrorService";

// How long what an action shows — a toast once a request is answered — is
// waited for before the agent is told what came of it.
const NOTIFICATIONS_SETTLE_MS = 600;

// How long a press said to leave the page is given to do it.
const NAVIGATION_GRACE_MS = 2000;

// What ends the run of the calls an agent made together, in this page: one
// of them taken by another page the conversation is open in — the rest is
// its own —, or one that left the page — the rest answered without running.
const TURN_ELSEWHERE = 'elsewhere';
const TURN_LEFT = 'left';

// What a call not run for that is answered.
// A code, as every error a tool answers (the loader's AgentToolError): what
// it means to an agent, its scenario says.
const NOT_RUN = 'not_run_page_left';

// What gathers the calls an agent made one after the other.
const TOOL_CALLS_GROUP = 'tool-calls';

// Where this layer's own words are.
const DOMAIN = 'WexampleSymfonyDesignSystemBundle.components.collection.chat.abstract-agent-chat.abstract-agent-chat::';

// A chat talked to by an agent that acts in the page. Over the chat of
// messages (abstract-entity-chat) it adds what an agent's turn is made of:
// the calls it makes to the page's tools, run once and answered
// (AgentToolsService); the answers held across a page the call left; the
// lines nobody reads — a call's answer, what the user did in the page —,
// kept in the thread and out of sight; what the user did, sent along with
// what they write. A chat says, in the words of its own entity, what a call
// is, what an answer is, and where to send one.
export default {
  extends: AbstractEntityChat,

  template: "#vue-template-wexample-symfony-design-system-bundle-vue-collection-chat-abstract-agent-chat",

  props: {
    // The calls the agent made, a line saying how many: unfolded, which
    // tools and with what — for who wants to see the agent work, not for
    // everyone.
    toolCallDetails: {
      type: Boolean,
      default: false
    }
  },

  watch: {
    // The agent's turn over, it no longer works in the page: the presence
    // a call of the turn took (runToolCall) is let go.
    awaitingReply(awaiting) {
      if (!awaiting) {
        this.app.services.agentTools?.presence.release(this.presenceKey());
      }
    }
  },

  mounted() {
    this.sendHeldToolResults();
  },

  beforeUnmount() {
    this.app.services.agentTools?.presence.release(this.presenceKey());
    document.removeEventListener(EVENT_AGENT_STOP, this.onAgentStop);
  },

  created() {
    // Stopped from anywhere — this chat, the presence's pill —: told alike.
    document.addEventListener(EVENT_AGENT_STOP, this.onAgentStop);
    // The calls made together, by the first of them (queueToolCall).
    this.toolTurns = new Map();
  },

  methods: {
    // An agent answers what is written to it.
    expectsReply() {
      return true;
    },

    // An agent at work is stopped by the user (AgentToolsService.stop()):
    // its calls refused from then on, and `agent:stop` said.
    canStop() {
      return Boolean(this.app.services.agentTools);
    },

    stopReply() {
      this.app.services.agentTools?.stop();
    },

    // The agent stopped: its answer no longer awaited, and whatever drives
    // it told (onAgentStopped).
    onAgentStop() {
      this.awaitingReply = false;
      this.onAgentStopped();
    },

    // What a chat driving an engine does once the agent is stopped — cut its
    // turn short where it runs. Nothing by default.
    onAgentStopped() {
    },

    // Spoken: a turn of the conversation, not a call, its answer, or what
    // the page said the user did.
    isSpoken(entity) {
      return !this.isToolLine(entity) && !this.isUserEvent(entity);
    },

    // Drawn: a call is — as a short line naming the tool —, its answer and
    // the user's doings are not.
    isMessageShown(entity) {
      return !this.isToolResult(entity) && !this.isUserEvent(entity);
    },

    getMessageText(entity) {
      const call = this.readToolCall(entity);

      return call ? this.getToolCallContent(call) : this.getMessageContent(entity);
    },

    // Whether a line is what the page said the user did (AgentUserEvents),
    // sent with the message that followed.
    isUserEvent() {
      return false;
    },

    // What the user did in the page since the agent last heard from it,
    // taken to be sent with what goes to it now: nothing for a chat whose
    // messages wait for nobody.
    takeUserEvents() {
      if (!this.expectsReply()) {
        return [];
      }

      return this.app.services.agentTools?.events.take() ?? [];
    },

    // Tool calls. The agent asks the page to run one of its tools with a line
    // of the thread (AgentToolsService); the page runs it once, however many
    // times the line reaches it, and answers with another line. A subclass
    // says how its entity carries both, and where the answer is sent.

    // The call a line carries — `{name, arguments}` —, null for any other line.
    // Read from the entity, or from the raw message a live topic carries.
    readToolCall() {
      return null;
    },

    // Whether a line is what the page answered to a call.
    isToolResult() {
      return false;
    },

    isToolLine(entity) {
      return Boolean(this.readToolCall(entity)) || this.isToolResult(entity);
    },

    // What names a call, the same each time it reaches the page.
    getToolCallId(entity) {
      return entity?.secureId ?? entity?.id ?? null;
    },

    // Tells the agent what came of a call: `results` is `[value]`, or
    // `[{error}]`; `userEvents` what the user did in the page meanwhile, for
    // a chat that passes it on; `contract` the view of the contract of the
    // component the call acted on, when it acted on one — whoever drives the
    // agent reads there how to use what the action answered.
    async postToolResult() {
      throw new Error('postToolResult(call, callId, results) must be implemented by a chat whose agent calls tools.');
    },

    // Tells whatever drives the agent that the page is left by a call, with
    // the answers held for the page reached (`held`: `{callId, call,
    // results, contract}` each) — for it to give them itself if that page sends none.
    // Nothing by default: a chat whose engine waits for no page.
    async postPageLeft() {
    },

    // By tool name, what draws its call in the thread: `(call) => string`.
    // None by default: a call is a short line naming the tool.
    getToolRenderers() {
      return {};
    },

    getToolCallContent(call) {
      const render = this.getToolRenderers()[call.name];

      return render ? render(call) : `${this.trans(`${DOMAIN}thread.tool`)} · ${call.name}`;
    },

    // The calls one after the other, one line: how many.
    getMessageGroupKey(entity) {
      return this.readToolCall(entity) ? TOOL_CALLS_GROUP : null;
    },

    getMessageGroupLabel(group) {
      if (group.groupKey !== TOOL_CALLS_GROUP) {
        return AbstractEntityThread.methods.getMessageGroupLabel.call(this, group);
      }

      const count = group.lines.length;

      return count > 1
        ? this.trans(`${DOMAIN}thread.tool_calls`, {'%count%': count})
        : this.trans(`${DOMAIN}thread.tool_call`);
    },

    isMessageGroupFoldable(group) {
      return group.groupKey !== TOOL_CALLS_GROUP || this.toolCallDetails;
    },

    // A call said in a few words: the tool it runs, by its own name, and
    // what it was given, short.
    getMessageGroupLineText(entity) {
      const call = this.readToolCall(entity);

      if (!call) {
        return null;
      }

      const name = this.app.services.agentTools?.toolName(call.name) ?? call.name;
      const said = Object.entries(call.arguments ?? {})
        .filter(([key]) => key !== 'label')
        .map(([key, value]) => `${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
        .join(' · ');

      return said ? `${name} — ${said}` : name;
    },

    // A call arriving on the live topic is run; anyone else speaking is heard.
    onLiveEntity(entity, payload) {
      if (this.readToolCall(entity)) {
        this.queueToolCall(entity);
      } else {
        AbstractEntityChat.methods.onLiveEntity.call(this, entity, payload);
      }
    },

    // The calls an agent made together say so (`turn`: this one's place,
    // what names each of them): run here in the order it wrote them, one
    // after the other — open the menu, then press what it shows —, whatever
    // the order their lines arrive in. Their answers go back as one turn,
    // gathered by whatever drives the agent. A call made alone runs at once.
    queueToolCall(entity) {
      const turn = this.readToolCall(entity).turn;

      if (!Array.isArray(turn?.calls) || turn.calls.length < 2) {
        this.runToolCall(entity);

        return;
      }

      const key = turn.calls[0];

      if (!this.toolTurns.has(key)) {
        this.toolTurns.set(key, {next: 0, waiting: new Map(), running: false, ended: null});
      }

      const state = this.toolTurns.get(key);
      state.waiting.set(turn.index, entity);
      this.runToolTurn(state);
    },

    // Each call of a turn once the one before it is done; none while one is
    // missing.
    async runToolTurn(state) {
      if (state.running) {
        return;
      }

      state.running = true;

      try {
        while (state.waiting.has(state.next)) {
          const entity = state.waiting.get(state.next);
          state.waiting.delete(state.next);
          state.next += 1;

          if (state.ended === TURN_LEFT) {
            await this.answerToolCallNotRun(entity);
          } else if (state.ended === null) {
            // Before the page is left: what was asked after it is answered
            // with it, from the page reached.
            state.ended = await this.runToolCall(entity, async () => {
              for (const index of [...state.waiting.keys()].sort((a, b) => a - b)) {
                await this.answerToolCallNotRun(state.waiting.get(index));
                state.waiting.delete(index);
              }
            }) ?? null;
          }
        }
      } finally {
        state.running = false;
      }
    },

    // A call made after one that left the page: taken, so that no other
    // page runs it, and answered as not run — from the page reached, with
    // the answer of the call that left.
    async answerToolCallNotRun(entity) {
      const call = this.readToolCall(entity);
      const callId = this.getToolCallId(entity);
      const agentTools = this.app.getServiceOrFail(AgentToolsService);

      if (!call || !callId || call.runBy === 'back' || !(await agentTools.take(callId, entity.tab ?? call.tab ?? null))) {
        return;
      }

      const conversation = this.getConversationKey();
      const results = [{error: NOT_RUN}];

      if (conversation) {
        agentTools.held.hold(conversation, {callId, call, results});
      } else {
        await this.postToolResult(call, callId, results, []);
      }
    },

    // Runs a call and answers it. Says what ends the turn it is of, if it
    // does (TURN_ELSEWHERE, TURN_LEFT); `beforeLeaving` is awaited before a
    // call leaves the page.
    async runToolCall(entity, beforeLeaving = null) {
      const call = this.readToolCall(entity);
      const callId = this.getToolCallId(entity);

      // A call the application's server answered itself — one of its own
      // tools — is shown in the thread and not run here.
      if (!call || !callId || call.runBy === 'back') {
        return;
      }

      // Null when the call already ran here, and the agent has its answer,
      // or when it is another tab's — the one its line names (`tab`, the
      // one the person last wrote from): shown here, run there.
      // Made for this conversation: what it leaves in the page is its own.
      const agentTools = this.app.getServiceOrFail(AgentToolsService);
      const conversation = this.getConversationKey();
      const startedAt = Date.now();
      const outcome = await agentTools.run(callId, call.name, call.arguments ?? {}, {caller: conversation ?? undefined, tab: entity.tab ?? call.tab ?? null});
      if (outcome === null) {
        return TURN_ELSEWHERE;
      }

      // The agent works in the page: the whole window says so
      // (AgentPresence) from its first call to the end of its turn — not
      // while it only thinks or writes, and without blinking between two
      // calls of one turn.
      if (this.awaitingReply) {
        this.app.services.agentTools?.presence.hold(this.presenceKey());
      }

      // An error by its code, with the facts the tool gave beside it.
      const results = [outcome.error !== undefined ? {...(outcome.facts ?? {}), error: outcome.error} : outcome.value];

      // A call leaving the page is answered from the page reached, once the
      // conversation is open there again to hear what comes next. A press
      // that ends up not leaving — a form sent in the background — is
      // answered from here after all.
      if (outcome.navigation && conversation) {
        agentTools.held.hold(conversation, {callId, call, results, contract: outcome.contract});
        await beforeLeaving?.();

        // Said before going: the page reached may hold no chat to send
        // them — whoever drives the agent then answers in its place. A
        // notice that fails holds nobody back: the press goes on.
        try {
          await this.postPageLeft(agentTools.held.of(conversation));
        } catch (error) {
          this.app.getServiceOrFail(ErrorService).capture(error);
        }

        let leaving = false;
        const onLeave = () => {
          leaving = true;
        };
        window.addEventListener('beforeunload', onLeave, {once: true});
        outcome.navigation.go();

        window.setTimeout(() => {
          window.removeEventListener('beforeunload', onLeave);

          if (!leaving) {
            this.sendHeldToolResults();
          }
        }, NAVIGATION_GRACE_MS);

        return TURN_LEFT;
      }

      // A call that only read has nothing to wait for.
      await this.postToolResult(
        call,
        callId,
        this.withNotifications(results, outcome.readOnly ? [] : await this.collectNotifications(startedAt)),
        this.takeUserEvents(),
        outcome.contract
      );

      if (outcome.navigation) {
        await beforeLeaving?.();
        outcome.navigation.go();

        return TURN_LEFT;
      }
    },

    // What the page told the reader in toasts from that moment on — what an
    // action did, as the reader saw it —, once it had time to say it.
    async collectNotifications(since) {
      await new Promise((resolve) => window.setTimeout(resolve, NOTIFICATIONS_SETTLE_MS));

      return this.app.services.toast?.shownSince(since) ?? [];
    },

    withNotifications(results, notifications) {
      if (!notifications.length) {
        return results;
      }

      return results.map((result) => (
        result && typeof result === 'object' && !result.error ? {...result, notifications} : result
      ));
    },

    // The answers held for this conversation by the page it was open in
    // before, sent from here, with where the page now is.
    async sendHeldToolResults() {
      const conversation = this.getConversationKey();
      if (!conversation) {
        return;
      }

      const agentTools = this.app.getServiceOrFail(AgentToolsService);

      if (!agentTools.held.has(conversation)) {
        return;
      }

      // What the page reached says on arriving — the flashes of the action,
      // as toasts — is part of the answer.
      const notifications = await this.collectNotifications(performance.timeOrigin);
      const arrived = {url: window.location.href, title: document.title};

      // The agent answers from what is sent here: the thread says so.
      this.awaitingReply = this.expectsReply();

      for (const held of agentTools.held.take(conversation)) {
        await this.postToolResult(
          held.call,
          held.callId,
          this.withNotifications(
            held.results.map((result) => (result && typeof result === 'object' && !result.error ? {...result, arrived} : result)),
            notifications
          ),
          this.takeUserEvents(),
          held.contract
        );
      }
    },

    // The user speaks again: an agent they stopped may act on what they say
    // — before it is sent, whatever chat sends it (a chat's own postMessage
    // included).
    async submitMessage(content, files = [], options = {}) {
      this.app.services.agentTools?.resume();
      await AbstractEntityChat.methods.submitMessage.call(this, content, files, options);
    },

    // Sends what the reader wrote, with what they did in the page since the
    // agent last heard from it: a chat whose engine reads it passes it on
    // (postAgentMessage); by default the message is written alone.
    async postMessage(content) {
      await this.postAgentMessage(content, this.takeUserEvents());
    },

    // What this chat holds the presence under: its own, beside the calls'.
    presenceKey() {
      return `chat:${this.$.uid}`;
    },

    async postAgentMessage(content, userEvents) {
      await this.getEntityRepository().createEntity(this.buildMessageEntity(content));
    }
  }
};
</script>
