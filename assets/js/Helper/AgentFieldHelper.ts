import { optionsFetch, optionsMerge, type Option } from './OptionsHelper';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

// What an agent reads and does of a field of a form, written once for both
// of its drawings — the server's (js/Class/Field, select/select.ts…) and the
// vue's (form-field.vue, select-input.vue…) —: one contract (`.ai.yml`), one
// answer, whichever draws it.

export type AgentFieldFacts = {
  name: string;
  value: unknown;
  required: boolean;
  disabled: boolean;
  errors?: string[];
  // A password: what it holds is never told, only whether it holds something.
  secret?: boolean;
};

export type AgentFieldChoice = { value: string; label: string };

// How many of its choices a select tells at once: a list of models runs
// long, and the rest are found by naming one.
export const AGENT_FIELD_CHOICES_SHOWN = 40;

// What a field holds, as an agent may read it: its value — a secret's never,
// only whether it is filled.
export function agentFieldValue(value: unknown, secret: boolean = false): Record<string, any> {
  return secret ? { filled: value !== '' && value !== null && value !== undefined } : { value };
}

// What an agent reads of a field: its name, what it holds, whether it is
// wanted, what the form said of its last value.
export function agentFieldState(facts: AgentFieldFacts): Record<string, any> {
  const errors = (facts.errors ?? []).filter(Boolean);

  return {
    name: facts.name,
    ...agentFieldValue(facts.value, facts.secret),
    required: facts.required,
    disabled: facts.disabled,
    ...(errors.length ? { errors } : {}),
  };
}

// What a field holds once written — and, in a form, that nothing is saved
// until the form is sent.
export function agentFieldWritten(value: unknown, inForm: boolean, secret: boolean = false): Record<string, any> {
  return { ...agentFieldValue(value, secret), ...(inForm ? { saved: false } : {}) };
}

// A select's state: the field's, the label of its choice, and its choices
// — `value (label)`, the value alone when it is its label — when they are
// few. Many, only how many: the first ones of a long list are no better
// than the others, and the agent finds the one it wants with `choices`.
export function agentFieldSelectState(facts: AgentFieldFacts, choices: AgentFieldChoice[]): Record<string, any> {
  const value = String(facts.value ?? '');
  const offered = choices.filter((choice) => choice.value !== '');

  return {
    ...agentFieldState(facts),
    label: choices.find((choice) => choice.value === value)?.label ?? '',
    ...(offered.length > AGENT_FIELD_CHOICES_SHOWN
      ? { choiceCount: offered.length }
      : { choices: offered.map(agentFieldChoiceSaid) }),
  };
}

// The choice named — its value or its label, whatever the case —, or an
// error naming some there are.
export function agentFieldChoiceFind(choices: AgentFieldChoice[], wanted: unknown): AgentFieldChoice {
  const needle = String(wanted ?? '').toLowerCase();
  const choice = choices.find((candidate) => candidate.value.toLowerCase() === needle || candidate.label.toLowerCase() === needle);

  if (!choice) {
    const named = choices.filter((candidate) => candidate.value !== '').slice(0, AGENT_FIELD_CHOICES_SHOWN).map((candidate) => candidate.label);

    throw new AgentToolError('unknown_choice', { choice: wanted, choices: named, ...(choices.length > AGENT_FIELD_CHOICES_SHOWN ? { more: choices.length - named.length } : {}) });
  }

  return choice;
}

// A choice as an agent reads it: `value (label)`, the value alone when it is
// its label.
export function agentFieldChoiceSaid(choice: AgentFieldChoice): string {
  return choice.label === choice.value ? choice.value : `${choice.value} (${choice.label})`;
}

// The texts asked, trimmed: `queries`, and `query` alone.
export function agentFieldQueries(args: Record<string, any>): string[] {
  const asked = [...(Array.isArray(args?.queries) ? args.queries : []), args?.query];

  return asked.map((text) => String(text ?? '').trim()).filter(Boolean);
}

// Where a field finds its choices: those it holds, and the source it asks
// as the reader types (`url`), when it has one.
export type AgentFieldChoicesSource = { own: Option[]; url?: string | null };

// The choices answering the texts asked, the best first: one holding every
// word of a text before one holding some, a word standing whole — between
// `/`, `-`, spaces — before one inside another (`mini` finds `gpt-5-mini`
// before `ministral`), the very value or label first of all. Asked of the
// source too, for each text, as typing it would. All of the field's own
// when nothing is asked.
export async function agentFieldChoicesSearch(source: AgentFieldChoicesSource, queries: string[]): Promise<Option[]> {
  if (!queries.length) {
    return optionsMerge(source.own);
  }

  const fetched = source.url ? (await Promise.all(queries.map((query) => optionsFetch(source.url as string, query)))).flat() : [];

  return optionsMerge(source.own, fetched)
    .map((option, index) => ({ option, index, score: Math.max(...queries.map((query) => agentFieldChoiceScore(option, query))) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ option }) => option);
}

// How well a choice answers a text: nothing when it holds none of its words.
function agentFieldChoiceScore(option: Option, query: string): number {
  const haystack = `${option.value} ${option.label}`.toLowerCase();
  const needle = query.trim().toLowerCase();
  const words = needle.split(/\s+/).filter(Boolean);

  if (option.value.toLowerCase() === needle || option.label.toLowerCase() === needle) {
    return 1000;
  }

  const found = words.filter((word) => haystack.includes(word));

  if (!found.length) {
    return 0;
  }

  const boundary = '[\\s/\\-_.:()]';
  const whole = found.filter((word) => new RegExp(`(^|${boundary})${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|${boundary})`).test(haystack)).length;

  return (found.length === words.length ? 100 : 0) + found.length * 10 + whole * 5 + (haystack.includes(needle) ? 3 : 0);
}

// What the action `choices` answers: the choices found, the first ones,
// how many more.
export function agentFieldChoicesAnswer(found: Option[]): Record<string, any> {
  const offered = found.filter((choice) => choice.value !== '');

  return {
    count: offered.length,
    choices: offered.slice(0, AGENT_FIELD_CHOICES_SHOWN).map(agentFieldChoiceSaid),
    ...(offered.length > AGENT_FIELD_CHOICES_SHOWN ? { more: offered.length - AGENT_FIELD_CHOICES_SHOWN } : {}),
  };
}

// The choice named, among the field's own or — asked by its words — the
// source's: as `agentFieldChoiceFind`, the source asked when the field's
// own do not hold it.
export async function agentFieldChoiceFindIn(source: AgentFieldChoicesSource, wanted: unknown): Promise<AgentFieldChoice> {
  const own = optionsMerge(source.own);

  try {
    return agentFieldChoiceFind(own, wanted);
  } catch (error) {
    if (!source.url) {
      throw error;
    }

    return agentFieldChoiceFind(optionsMerge(own, await optionsFetch(source.url, String(wanted ?? ''))), wanted);
  }
}

// Tags as an agent gives them: a list, or words parted by the separator.
export function agentFieldTagsOf(given: unknown, separator: string = ','): string[] {
  const list = Array.isArray(given) ? given : String(given ?? '').split(separator);

  return [...new Set(list.map((tag) => String(tag ?? '').trim()).filter(Boolean))];
}

// A tags field's state: the field's, its tags its value, its own suggestions
// — the first ones —, and whether a source holds more.
export function agentFieldTagsState(facts: AgentFieldFacts, suggestions: Option[], searchable: boolean): Record<string, any> {
  const offered = suggestions.filter((suggestion) => suggestion.value !== '').map(agentFieldChoiceSaid);

  return {
    ...agentFieldState(facts),
    ...(offered.length ? { suggestions: offered.slice(0, AGENT_FIELD_CHOICES_SHOWN) } : {}),
    ...(offered.length > AGENT_FIELD_CHOICES_SHOWN ? { moreSuggestions: offered.length - AGENT_FIELD_CHOICES_SHOWN } : {}),
    ...(searchable ? { searchable: true } : {}),
  };
}

// What a tags field does for an agent, given how it reads and writes its
// tags: the same actions whichever draws it.
export function agentFieldTagsActions(field: {
  read: () => string[];
  write: (tags: string[]) => void | Promise<void>;
  source: () => AgentFieldChoicesSource;
  written: () => Record<string, any>;
  separator: string;
}): Record<string, (args: Record<string, any>) => any> {
  const write = async (tags: string[]) => {
    await field.write(tags);

    return field.written();
  };

  return {
    get: () => ({ value: field.read() }),
    suggestions: async (args) => agentFieldChoicesAnswer(await agentFieldChoicesSearch(field.source(), agentFieldQueries(args))),
    add: ({ tags }) => write([...field.read(), ...agentFieldTagsOf(tags, field.separator)]),
    remove: ({ tags }) => {
      const removed = agentFieldTagsOf(tags, field.separator).map((tag) => tag.toLowerCase());

      return write(field.read().filter((tag) => !removed.includes(tag.toLowerCase())));
    },
    set: ({ value }) => write(agentFieldTagsOf(value, field.separator)),
    clear: () => write([]),
  };
}

export type AgentFieldPair = { key: string; value: string };

// Pairs as an agent gives them: a list of `{key, value}`, or an object
// mapping keys to values.
export function agentFieldPairsOf(given: unknown): AgentFieldPair[] {
  const list = Array.isArray(given)
    ? given
    : Object.entries(given && typeof given === 'object' ? given as Record<string, unknown> : {}).map(([key, value]) => ({ key, value }));

  return list
    .map((pair: any) => ({ key: String(pair?.key ?? '').trim(), value: String(pair?.value ?? '') }))
    .filter((pair) => pair.key !== '' || pair.value !== '');
}

// A pairs field's state: the field's, its pairs its value, and the keys it
// holds more than once.
export function agentFieldPairsState(facts: AgentFieldFacts): Record<string, any> {
  const pairs = agentFieldPairsOf(facts.value);
  const seen = new Set<string>();
  const twice = new Set<string>();

  pairs.forEach(({ key }) => (seen.has(key) ? twice.add(key) : seen.add(key)));

  return { ...agentFieldState({ ...facts, value: pairs }), ...(twice.size ? { duplicates: [...twice] } : {}) };
}

// What a pairs field does for an agent, given how it reads and writes its
// pairs: the same actions whichever draws it.
export function agentFieldPairsActions(field: {
  read: () => AgentFieldPair[];
  write: (pairs: AgentFieldPair[]) => void | Promise<void>;
  written: () => Record<string, any>;
}): Record<string, (args: Record<string, any>) => any> {
  const write = async (pairs: AgentFieldPair[]) => {
    await field.write(pairs);

    return field.written();
  };

  return {
    get: () => ({ value: field.read() }),
    put: ({ key, value }) => {
      const wanted = String(key ?? '').trim();

      if (!wanted) {
        throw new AgentToolError('key_required');
      }

      const pairs = field.read();
      const held = pairs.findIndex((pair) => pair.key === wanted);

      return write(held >= 0
        ? pairs.map((pair, index) => (index === held ? { key: wanted, value: String(value ?? '') } : pair))
        : [...pairs, { key: wanted, value: String(value ?? '') }]);
    },
    remove: ({ keys }) => {
      const removed = (Array.isArray(keys) ? keys : [keys]).map((key) => String(key ?? '').trim());

      return write(field.read().filter((pair) => !removed.includes(pair.key)));
    },
    set: ({ value }) => write(agentFieldPairsOf(value)),
    clear: () => write([]),
  };
}

// What a list field does for an agent — the collection's items, added, taken
// off, moved —, given how it reads and changes them: the same actions
// whichever draws it. Adding or taking off refused where the field does.
export function agentFieldCollectionActions(field: {
  read: () => unknown[];
  add: (value?: unknown) => void | Promise<void>;
  remove: (index: number) => void | Promise<void>;
  move: (index: number, to: number) => void | Promise<void>;
  canAdd: () => boolean;
  canRemove: () => boolean;
  written: () => Record<string, any>;
}): Record<string, (args: Record<string, any>) => any> {
  const at = (index: unknown): number => {
    const position = Number(index);

    if (!Number.isInteger(position) || position < 0 || position >= field.read().length) {
      throw new AgentToolError('unknown_item', { index, items: field.read().length });
    }

    return position;
  };
  const adding = () => {
    if (!field.canAdd()) {
      throw new AgentToolError('list_full');
    }
  };
  const removing = () => {
    if (!field.canRemove()) {
      throw new AgentToolError('not_removable');
    }
  };

  return {
    get: () => ({ value: field.read() }),
    add: async (args) => {
      adding();
      await field.add('value' in (args ?? {}) ? args.value : undefined);

      return { ...field.written(), index: field.read().length - 1 };
    },
    remove: async ({ index }) => {
      removing();
      await field.remove(at(index));

      return field.written();
    },
    move: async ({ index, to }) => {
      const from = at(index);
      const target = Math.max(0, Math.min(field.read().length - 1, Number(to)));

      await field.move(from, target);

      return field.written();
    },
    set: async ({ value }) => {
      const items = Array.isArray(value) ? value : [];

      if (field.read().length) {
        removing();
      }

      if (items.length) {
        adding();
      }

      for (let index = field.read().length - 1; index >= 0; index--) {
        await field.remove(index);
      }

      for (const item of items) {
        await field.add(item);
      }

      return field.written();
    },
  };
}

// A list field's state: the field's, its items its value, how many, and
// what it lets do.
export function agentFieldCollectionState(facts: AgentFieldFacts, can: { add: boolean; remove: boolean }): Record<string, any> {
  const items = Array.isArray(facts.value) ? facts.value : [];

  return { ...agentFieldState(facts), count: items.length, canAdd: can.add, canRemove: can.remove };
}
