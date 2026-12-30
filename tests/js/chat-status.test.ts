// The line at the foot of a conversation: what it draws of what it is handed,
// and a choice asked for rather than taken.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { vueInstance } from './vue-instance.ts';

register('./hooks.mjs', import.meta.url);

const ChatStatus = (await import('../../assets/components/chat-status/chat-status.vue?script')).default;

const context = { key: 'context', kind: 'gauge', label: 'Context', value: 10, max: 100, warnAt: 80 };
const model = {
  key: 'model',
  kind: 'choice',
  label: 'Model',
  value: 'small',
  options: [{ value: 'small', label: 'Small' }, { value: 'large', label: 'Large' }]
};

test('what is not known is not drawn, a value of zero is', () => {
  const { vm } = vueInstance(ChatStatus, { items: [{ ...context, value: null }, model, { ...context, key: 'zero', value: 0 }] });

  assert.deepEqual(vm.shownItems.map(({ key }: any) => key), ['model', 'zero']);
});

test('a gauge warns from where it is told to', () => {
  const { vm } = vueInstance(ChatStatus, { items: [] });

  assert.equal(vm.gaugeType(context), 'default');
  assert.equal(vm.gaugeType({ ...context, value: 80 }), 'warning');
  assert.equal(vm.gaugeType({ ...context, value: 99, warnAt: undefined }), 'default');
});

test('a choice is offered unless it is only read, its value said even out of its options', () => {
  const { vm } = vueInstance(ChatStatus, { items: [] });

  assert.equal(vm.isChoosable(model), true);
  assert.equal(vm.isChoosable({ ...model, readonly: true }), false);
  assert.equal(vm.isChoosable({ ...model, options: [] }), false);
  assert.equal(vm.choiceLabel(model), 'Small');
  assert.equal(vm.choiceLabel({ ...model, value: 'retired' }), 'retired');
});

test('another value is asked for, the one in force is not asked again', () => {
  const { vm, emitted } = vueInstance(ChatStatus, { items: [model] });

  vm.choose(model, { value: 'small' });
  assert.equal(emitted.length, 0);
  vm.choose(model, { value: 'large' });
  assert.deepEqual(emitted, [['change', { key: 'model', value: 'large' }]]);
  assert.equal(model.value, 'small');
});
