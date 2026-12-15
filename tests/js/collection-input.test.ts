// A collection: its items held as the form holds them, each posted under its
// index as its entry would be alone, none posted for an empty list; what an
// item added starts from; the field adding, taking off and moving items, the
// key of each kept with it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { vueInstance } from './vue-instance.ts';

register('./hooks.mjs', import.meta.url);

const { formDefinitionStartValue, formDefinitionCollectionTemplate, formDefinitionData } = await import('../../assets/js/Helper/FormDefinitionHelper.ts');
const CollectionInput = (await import('../../assets/components/form/collection-input/collection-input.vue?script')).default;

const property = { type: 'collection', name: 'property', label: 'Property', entry: { type: 'textarea', name: 'property', label: 'Property' }, items: ['{"a": 1}'], template: '{"name": ""}' };
const flags = { type: 'collection', name: 'flags', label: 'Flags', entry: { type: 'switch', name: 'flags', label: 'Flags' }, items: [true, false] };
const form = { name: 'node', action: '/node', token: null, fields: [property, flags] };

const posted = (data: FormData) => [...data.entries()].map(([key, value]) => [key, String(value)]);

test('a collection is held as its items, each as its entry holds one', () => {
  assert.deepEqual(formDefinitionStartValue(property), ['{"a": 1}']);
  assert.deepEqual(formDefinitionStartValue(flags), [true, false]);
  assert.deepEqual(formDefinitionStartValue(property, ['x', 'y']), ['x', 'y']);
});

test('an item added starts from the example, or from its entry empty', () => {
  assert.equal(formDefinitionCollectionTemplate(property), '{"name": ""}');
  assert.equal(formDefinitionCollectionTemplate(flags), false);
  assert.equal(formDefinitionCollectionTemplate({ ...property, template: undefined }), '');
});

test('each item is posted under its index as its entry would be; none for an empty list', () => {
  assert.deepEqual(posted(formDefinitionData(form, { property: ['b', 'a'], flags: [false, true] })), [
    ['node[property][0]', 'b'],
    ['node[property][1]', 'a'],
    ['node[flags][1]', '1']
  ]);
  assert.deepEqual(posted(formDefinitionData(form, { property: [], flags: [] })), []);
});

test('the field adds from its example, takes off and moves, each item keeping its key', () => {
  const { vm, emitted } = vueInstance(CollectionInput, { modelValue: ['a', 'b'], template: { name: '' }, name: 'node[property]' });
  const [keyA, keyB] = vm.keys;

  vm.add();
  assert.deepEqual(emitted.at(-1), ['update:modelValue', ['a', 'b', { name: '' }]]);
  // A copy, not the example itself.
  assert.notEqual(emitted.at(-1)[1][2], vm.template);

  // The list handed back by what holds it, as vue's watcher takes it.
  vm.modelValue = ['a', 'b'];
  vm.pending = null;
  vm.keys = [keyA, keyB];
  vm.move(0, 'down');
  assert.deepEqual(emitted.at(-1), ['update:modelValue', ['b', 'a']]);
  assert.deepEqual(vm.keys, [keyB, keyA]);

  const count = emitted.length;
  vm.move(0, 'up');
  assert.equal(emitted.length, count);

  vm.modelValue = ['b', 'a'];
  vm.pending = null;
  vm.remove(0);
  assert.deepEqual(emitted.at(-1), ['update:modelValue', ['a']]);
  assert.equal(vm.itemName(1), 'node[property][1]');
});

test('items changed in one tick each keep their change, the list not yet handed back', () => {
  const { vm, emitted } = vueInstance(CollectionInput, { modelValue: [50, 30, 20], name: 'trigger[factors]' });

  // Fields answering one another: each writes its own item before the one
  // holding the list has handed the first change back.
  vm.update(0, 60);
  vm.update(1, 24);
  vm.update(2, 16);
  assert.deepEqual(emitted.at(-1), ['update:modelValue', [60, 24, 16]]);

  // Handed back: the list held is the one read again.
  vm.modelValue = [60, 24, 16];
  vm.pending = null;
  vm.update(1, 25);
  assert.deepEqual(emitted.at(-1), ['update:modelValue', [60, 25, 16]]);
});

// A collection of groups: each item several fields held together, a record.
const DynamicField = (await import('../../assets/components/form/dynamic-field/dynamic-field.vue?script')).default;

const factor = {
  type: 'group',
  name: 'factors',
  label: 'Factors',
  fields: [
    { type: 'select', name: 'kind', label: 'Kind', choices: [{ label: 'Schedule', value: 'schedule' }, { label: 'Random', value: 'random' }] },
    { type: 'range', name: 'weight', label: 'Weight', min: 1, max: 100, step: 1 },
    { type: 'number', name: 'every', label: 'Every', visible_when: { field: 'kind', in: ['schedule'] } },
    { type: 'switch', name: 'strict', label: 'Strict', value: '1' }
  ]
};
const factors = {
  type: 'collection',
  name: 'factors',
  label: 'Factors',
  entry: factor,
  items: [{ kind: 'schedule', weight: '40', every: '5', strict: true }],
  template: { kind: 'random', weight: '50', every: '', strict: false }
};
const trigger = { name: 'trigger', action: '/trigger', token: null, fields: [factors] };

test('a collection of groups is held as records, each field as it holds its own', () => {
  assert.deepEqual(formDefinitionStartValue(factors), [{ kind: 'schedule', weight: '40', every: '5', strict: true }]);
  // A record lacking a field: that field empty, as it holds nothing.
  assert.deepEqual(formDefinitionStartValue(factors, [{ kind: 'random' }]), [{ kind: 'random', weight: '', every: '', strict: false }]);
});

test('a group added starts from the example, a record of its fields', () => {
  assert.deepEqual(formDefinitionCollectionTemplate(factors), { kind: 'random', weight: '50', every: '', strict: false });
  assert.deepEqual(formDefinitionCollectionTemplate({ ...factors, template: undefined }), { kind: '', weight: '', every: '', strict: false });
});

test('each field of a group is posted under its item; one hidden by a field of the same item, empty', () => {
  const items = [
    { kind: 'schedule', weight: '40', every: '5', strict: true },
    // `every` follows this item's kind, not the first's: hidden here, posted empty.
    { kind: 'random', weight: '70', every: '15', strict: false }
  ];

  assert.deepEqual(posted(formDefinitionData(trigger, { factors: items })), [
    ['trigger[factors][0][kind]', 'schedule'],
    ['trigger[factors][0][weight]', '40'],
    ['trigger[factors][0][every]', '5'],
    ['trigger[factors][0][strict]', '1'],
    ['trigger[factors][1][kind]', 'random'],
    ['trigger[factors][1][weight]', '70'],
    ['trigger[factors][1][every]', '']
  ]);
  assert.deepEqual(posted(formDefinitionData(trigger, { factors: [] })), []);
});

test('a group draws the fields its own record shows, each named under it, and changes one of them', () => {
  const { vm, emitted } = vueInstance(DynamicField, { field: factor, modelValue: { kind: 'random', weight: '70', every: '15' }, name: 'trigger[factors][1]' });

  assert.deepEqual(vm.groupFields.map((inner) => inner.name), ['kind', 'weight', 'strict']);
  assert.equal(vm.groupName(factor.fields[2]), 'trigger[factors][1][every]');

  vm.setGroupValue(factor.fields[0], 'schedule');
  assert.deepEqual(emitted.at(-1), ['update:modelValue', { kind: 'schedule', weight: '70', every: '15' }]);
  // Another of its fields changed in the same tick: both kept.
  vm.setGroupValue(factor.fields[1], '80');
  assert.deepEqual(emitted.at(-1), ['update:modelValue', { kind: 'schedule', weight: '80', every: '15' }]);

  vm.modelValue = { kind: 'schedule', weight: '70', every: '15' };
  vm.pendingRecord = null;
  assert.deepEqual(vm.groupFields.map((inner) => inner.name), ['kind', 'weight', 'every', 'strict']);
});
