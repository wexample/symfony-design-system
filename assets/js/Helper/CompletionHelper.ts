// Words offered while one types, after a sign that calls them: `@` for
// someone, `#` for a channel, `/` for a command. Written once for every field
// that offers some (WithCompletionVueMixin).

// One of the words offered: `value` is what is put in the text, after the
// sign. The rest is how it is shown (completion-list).
export type CompletionItem = {
  value: string;
  label?: string | null;
  // At the end of the line, quieter: how it is typed.
  hint?: string | null;
  // After the name: what it does.
  description?: string | null;
  // The face of someone, as `avatar` takes it.
  avatar?: { label?: string; src?: string | null; emoji?: string | null } | null;
};

export type CompletionSource<T extends CompletionItem = CompletionItem> = {
  trigger: string;
  items: T[];
  // What the list is, for whoever cannot see it.
  label?: string | null;
  // How many are offered at most.
  max?: number;
};

export type CompletionQuery = { source: CompletionSource; start: number; query: string };

const QUERY_MAX_LENGTH = 32;
const OFFERED_MAX = 50;

// A word as it is compared: without case, without accents.
export function completionFold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

// The word being typed, the caret at its end: which source its sign calls,
// where the sign stands and what follows it; null when the caret is in none.
// The sign begins a word, and is not in it again: an address or a path is
// neither someone nor a command.
export function completionQuery(text: string, caret: number, sources: CompletionSource[]): CompletionQuery | null {
  const word = /\S*$/u.exec(text.slice(0, caret))![0];
  const source = sources.find(({ trigger }) => word.startsWith(trigger));
  const query = source ? word.slice(source.trigger.length) : '';

  if (!source || query.includes(source.trigger) || query.length > QUERY_MAX_LENGTH) {
    return null;
  }

  return { source, start: caret - word.length, query };
}

// The words a query calls: those whose value or name starts with it first,
// then those who hold it elsewhere.
export function completionMatches<T extends CompletionItem>(source: CompletionSource<T>, query: string): T[] {
  const wanted = completionFold(query);
  const starts: T[] = [];
  const holds: T[] = [];

  for (const item of source.items) {
    const names = [item.value, item.label ?? ''].map(completionFold);

    if (names.some((name) => name.startsWith(wanted))) {
      starts.push(item);
    } else if (names.some((name) => name.includes(wanted))) {
      holds.push(item);
    }
  }

  return [...starts, ...holds].slice(0, source.max ?? OFFERED_MAX);
}

// Whether a word is typed whole: nothing is left to complete.
export function completionIsWhole(item: CompletionItem, query: string): boolean {
  return completionFold(item.value) === completionFold(query);
}

// The text with a word put in place of what was typed of it — from its sign
// to the caret —, a space after; and where the caret goes.
export function completionInsert(text: string, caret: number, { source, start }: CompletionQuery, item: CompletionItem): { text: string; caret: number } {
  const inserted = `${source.trigger}${item.value} `;
  const after = text.slice(caret).replace(/^\s/, '');

  return { text: text.slice(0, start) + inserted + after, caret: start + inserted.length };
}
