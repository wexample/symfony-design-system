// A form in parts (`sections`, a field's `section`), laid as symfony-forms'
// FormSectionHelper lays the form theme's rows: the fields of a part that
// follow one another together, parts that follow one another side by side, a
// field of no part where it stands; a part with none of its fields shown
// hidden with them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./hooks.mjs', import.meta.url);

const { formDefinitionLayout, formDefinitionVisible } = await import('../../assets/js/Helper/FormDefinitionHelper.ts');

const form = {
  name: 'condition',
  action: '/condition',
  token: null,
  sections: [{ name: 'left', label: 'What is read' }, { name: 'right', label: 'Against' }],
  fields: [
    { type: 'text', name: 'role', label: 'Role' },
    { type: 'select', name: 'left', label: 'Left', section: 'left' },
    { type: 'number', name: 'left_period', label: 'Period', section: 'left' },
    { type: 'select', name: 'right', label: 'Right', section: 'right' },
    { type: 'number', name: 'value', label: 'Value', section: 'right', visible_when: { field: 'right', in: ['value'] } },
    { type: 'text', name: 'note', label: 'Note' }
  ]
};

const shape = (layout) => layout.map((item) => ('zones' in item
  ? item.zones.map((zone) => `${zone.label}: ${zone.fields.map((field) => field.name).join(' ')}`)
  : item.field.name));

test('fields of a part stand together, parts side by side, a field of no part where it stands', () => {
  assert.deepEqual(shape(formDefinitionLayout(form, () => true)), [
    'role',
    ['What is read: left left_period', 'Against: right value'],
    'note'
  ]);
});

test('a field not shown is left out, a part with none hidden with them', () => {
  const shown = (values) => (field) => formDefinitionVisible(field, values);

  assert.deepEqual(shape(formDefinitionLayout(form, shown({ right: 'price' })))[1], ['What is read: left left_period', 'Against: right']);

  const onlyValue = { ...form, fields: form.fields.filter((field) => field.name !== 'right') };
  assert.deepEqual(shape(formDefinitionLayout(onlyValue, shown({ right: 'price' }))), ['role', ['What is read: left left_period'], 'note']);
});

test('a part named by no heading is headed by its name; a form in no parts is its fields', () => {
  const unnamed = { ...form, sections: [] };
  assert.equal(shape(formDefinitionLayout(unnamed, () => true))[1][0], 'left: left left_period');

  const plain = { ...form, sections: undefined, fields: form.fields.map(({ section, ...field }) => field) };
  assert.deepEqual(shape(formDefinitionLayout(plain, () => true)), ['role', 'left', 'left_period', 'right', 'value', 'note']);
});
