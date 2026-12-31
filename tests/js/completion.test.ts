// Words offered as one types: the word found before the caret by the sign it
// begins with, those it calls, the one chosen put in its place — and the keys a
// field leaves to the list, or keeps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { vueInstance } from './vue-instance.ts';

register('./hooks.mjs', import.meta.url);

const { completionQuery, completionMatches, completionInsert } = await import('../../assets/js/Helper/CompletionHelper.ts');
const Composer = (await import('../../assets/components/composer/composer.vue?script')).default;
const TextInput = (await import('../../assets/components/form/text-input/text-input.vue?script')).default;
const TextareaInput = (await import('../../assets/components/form/textarea-input/textarea-input.vue?script')).default;

const people = { trigger: '@', items: [{ value: 'maya', label: 'Maya Chen' }, { value: 'ÉlodieMartin', label: 'Élodie Martin' }, { value: 'tom', label: 'Tom Ruiz' }] };
const commands = { trigger: '/', items: [{ value: 'tldr' }, { value: 'prompt-explore' }, { value: 'prompt-screen' }] };
const sources = [people, commands];
const found = (text: string, caret = text.length) => {
  const query = completionQuery(text, caret, sources);

  return query && [query.source.trigger, query.start, query.query];
};
const values = (items: { value: string }[]) => items.map(({ value }) => value);

test('the word typed is found before the caret, by the sign it begins with', () => {
  assert.deepEqual(found('Hello @ma'), ['@', 6, 'ma']);
  assert.deepEqual(found('/'), ['/', 0, '']);
  assert.deepEqual(found('see that /pro now', 13), ['/', 9, 'pro']);
  assert.equal(found('mail@host'), null);
  assert.equal(found('Hello @maya and'), null);
  assert.equal(found('in /home/someone'), null);
});

test('the words called: starting with it first, accents and case aside', () => {
  assert.deepEqual(values(completionMatches(people, 'ELO')), ['ÉlodieMartin']);
  assert.deepEqual(values(completionMatches(people, 'm')), ['maya', 'ÉlodieMartin', 'tom']);
  assert.deepEqual(values(completionMatches(commands, 'screen')), ['prompt-screen']);
  assert.deepEqual(values(completionMatches({ ...commands, max: 2 }, '')), ['tldr', 'prompt-explore']);
});

test('the word chosen takes the place of what was typed, the caret after it', () => {
  assert.deepEqual(
    completionInsert('Hi @ma there', 6, { source: people, start: 3, query: 'ma' }, people.items[0]),
    { text: 'Hi @maya there', caret: 9 }
  );
});

// A composer with a field to type in: `type` leaves the caret at its end.
function composer() {
  const sent: string[] = [];
  const { vm } = vueInstance(Composer, {
    mentions: [{ id: 1, label: 'Maya Chen', handle: 'maya' }],
    completions: [commands],
    submit: async (content: string) => { sent.push(content); }
  });
  const input = { value: '', selectionStart: 0, focus() {}, setSelectionRange(start: number) { this.selectionStart = start; } };
  vm.$refs = { input };
  vm.$nextTick = (fn: () => void) => fn();

  return {
    vm,
    sent,
    type(text: string) {
      vm.draft = input.value = text;
      input.selectionStart = text.length;
      vm.readCompletion();
    },
    press(key: string) {
      vm.onKeydown({ key, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, preventDefault() {}, stopPropagation() {} });
    }
  };
}

test('the arrows choose and Enter puts in, nothing being sent', () => {
  const { vm, sent, type, press } = composer();

  type('look /pro');
  assert.deepEqual(values(vm.completionOffered), ['prompt-explore', 'prompt-screen']);
  press('ArrowDown');
  press('Enter');
  assert.equal(vm.draft, 'look /prompt-screen ');
  assert.equal(vm.completion, null);
  assert.deepEqual(sent, []);

  type('ask @');
  assert.deepEqual(values(vm.completionOffered), ['maya']);
});

test('a word typed whole is sent by Enter; Escape leaves the list and the text', () => {
  const { vm, sent, type, press } = composer();

  type('/pro');
  press('Escape');
  assert.deepEqual([vm.completion, vm.draft], [null, '/pro']);

  type('is it done? /tldr');
  press('Enter');
  assert.deepEqual(sent, ['is it done? /tldr']);
});

for (const [name, Field] of Object.entries({ TextInput, TextareaInput })) {
  test(`what is typed stays while words are offered, no parent holding it (${name})`, () => {
    const { vm } = vueInstance(Field, { modelValue: '', completions: [commands] });
    const input = { value: 'look /pro', selectionStart: 9, focus() {}, setSelectionRange() {} };
    vm.$refs = { input };
    vm.$nextTick = (fn: () => void) => fn();

    vm.onInput({ target: input });
    assert.equal(vm.completionOffered.length, 2);
    assert.equal(vm.current, 'look /pro');

    vm.chooseCompletion(vm.completionOffered[0]);
    assert.equal(vm.current, 'look /prompt-explore ');
  });
}
