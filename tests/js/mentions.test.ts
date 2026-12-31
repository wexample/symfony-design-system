// Someone named in a message: offered as any word a sign calls, those a message
// names, and the names set apart in what is drawn — outside tags only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./hooks.mjs', import.meta.url);

const { mentionCompletion, mentionFound, mentionMark } = await import('../../assets/js/Helper/MentionHelper.ts');

const people = [
  { id: 1, label: 'Maya Chen', handle: 'maya' },
  { id: 2, label: 'Élodie Martin' },
  { id: 3, label: 'Tom Ruiz', handle: 'tom' }
];

test('people are offered after @, put in by their handle', () => {
  const { trigger, label, items } = mentionCompletion(people, 'People');

  assert.equal(trigger, '@');
  assert.equal(label, 'People');
  assert.deepEqual(items.map(({ value, label, hint }) => [value, label, hint]), [
    ['maya', 'Maya Chen', '@maya'],
    ['ÉlodieMartin', 'Élodie Martin', '@ÉlodieMartin'],
    ['tom', 'Tom Ruiz', '@tom']
  ]);
});

test('the people a message names, and their names set apart outside tags', () => {
  assert.deepEqual(mentionFound('Ask @maya and @tom, not @nobody.', people).map((p) => p.id), [1, 3]);
  assert.equal(
    mentionMark('<p>Ask @maya.</p><a href="/@maya">@tom</a>', people),
    '<p>Ask <span class="mention" title="Maya Chen">@maya</span>.</p><a href="/@maya"><span class="mention" title="Tom Ruiz">@tom</span></a>'
  );
});
