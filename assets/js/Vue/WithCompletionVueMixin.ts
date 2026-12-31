import CompletionList from '../../components/completion-list/completion-list.vue';
import {
  completionInsert,
  completionIsWhole,
  completionMatches,
  completionQuery,
  type CompletionItem,
  type CompletionSource
} from '../Helper/CompletionHelper';

// A field offering words while one types (CompletionHelper), in the list under
// or over it (completion-list). The field says which element is typed in and
// takes the text completed; its template draws the list and hands over what
// happens to the caret — `readCompletion` on input, click and the arrows,
// `closeCompletion` on blur — and `onCompletionKeydown` first of its keys.
export default {
  components: {
    CompletionList
  },

  props: {
    // What is offered, by the sign that calls it — [{ trigger, items:
    // [{ value, label, hint, description, avatar }], label, max }].
    completions: {
      type: Array,
      default: () => []
    }
  },

  data() {
    return {
      // The word being typed — which source, where it starts, what is typed
      // of it —, and which of those offered the arrows stand on.
      completion: null,
      completionIndex: 0
    };
  },

  computed: {
    completionOffered(): CompletionItem[] {
      return this.completion ? completionMatches(this.completion.source, this.completion.query) : [];
    }
  },

  methods: {
    getCompletionSources(): CompletionSource[] {
      return this.completions;
    },

    getCompletionInput(): HTMLInputElement | HTMLTextAreaElement | null {
      return this.$refs.input ?? null;
    },

    applyCompletion(_text: string): void {
      throw new Error('applyCompletion(text) must be implemented.');
    },

    readCompletion(): void {
      const sources = this.getCompletionSources();
      const input = sources.length ? this.getCompletionInput() : null;
      // A field of another kind — a number, a date — has no caret to read.
      const caret = input?.selectionStart ?? null;
      const found = caret !== null ? completionQuery(input.value, caret, sources) : null;

      if (found?.start !== this.completion?.start || found?.query !== this.completion?.query) {
        this.completionIndex = 0;
      }

      this.completion = found;
    },

    closeCompletion(): void {
      this.completion = null;
    },

    // The arrows, Enter, Tab and Escape, while words are offered: whether the
    // key was theirs. Enter leaves a word typed whole to whatever it does in
    // the field — a command is sent as it is finished.
    onCompletionKeydown(event: KeyboardEvent): boolean {
      const offered = this.completionOffered;

      if (!offered.length || event.isComposing) {
        return false;
      }

      const item = offered[this.completionIndex];

      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        this.completionIndex = (this.completionIndex + (event.key === 'ArrowDown' ? 1 : offered.length - 1)) % offered.length;
      } else if (event.key === 'Tab' || (event.key === 'Enter' && !completionIsWhole(item, this.completion.query))) {
        this.chooseCompletion(item);
      } else if (event.key === 'Escape') {
        this.closeCompletion();
        // The list alone is left, not what holds the field.
        event.stopPropagation();
      } else {
        return false;
      }

      event.preventDefault();

      return true;
    },

    chooseCompletion(item: CompletionItem): void {
      const input = this.getCompletionInput();
      const { text, caret } = completionInsert(input.value, input.selectionStart ?? input.value.length, this.completion, item);

      this.applyCompletion(text);
      this.closeCompletion();
      this.$nextTick(() => {
        input.focus();
        input.setSelectionRange(caret, caret);
      });
    }
  }
};
