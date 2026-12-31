// Someone named in a message — `@maya` —, written once for the composer
// offering who to name and for whatever draws the message sent.

import { completionFold, type CompletionSource } from './CompletionHelper';

export type MentionPerson = { id?: string | number; label: string; handle?: string | null; src?: string | null; emoji?: string | null };

// How many are offered at most: one types a letter more rather than read on.
const MENTIONS_OFFERED = 6;

// What a person is named by in a message: their handle, else their name in
// one word.
export function mentionHandle(person: MentionPerson): string {
  return person.handle || person.label.replace(/\s+/g, '');
}

// The people one may name, as a field offers them after `@` (CompletionHelper).
export function mentionCompletion(people: MentionPerson[], label: string | null = null): CompletionSource {
  return {
    trigger: '@',
    label,
    max: MENTIONS_OFFERED,
    items: people.map((person) => ({
      value: mentionHandle(person),
      label: person.label,
      hint: `@${mentionHandle(person)}`,
      avatar: { label: person.label, src: person.src || null, emoji: person.emoji || null }
    }))
  };
}

// The people a text names, by their handle, each once.
export function mentionFound<T extends MentionPerson>(text: string, people: T[]): T[] {
  const handles = new Set([...text.matchAll(/(^|\s)@([^\s@]+)/gu)].map((found) => completionFold(found[2].replace(/[.,;:!?)]+$/u, ''))));

  return people.filter((person) => handles.has(completionFold(mentionHandle(person))));
}

// Html with the people it names set apart (`.mention`), outside its tags
// only — inside a link's text too, never in an attribute.
export function mentionMark(html: string, people: MentionPerson[]): string {
  const byHandle = new Map(people.map((person) => [completionFold(mentionHandle(person)), person]));

  return html.replace(/(<[^>]*>)|((?:^|(?<=[\s>(]))@([^\s@<]+?))(?=[\s.,;:!?)<]|$)/gu, (whole, tag, mention, handle) => {
    if (tag) {
      return tag;
    }

    const person = byHandle.get(completionFold(handle));

    return person ? `<span class="mention" title="${person.label.replace(/"/g, '&quot;')}">${mention}</span>` : whole;
  });
}
