// A list's items, each a part acted on by its own id: what find_text reads of
// them, and the list's action an action asked of one runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { vueInstance } from './vue-instance.ts';

register('./hooks.mjs', import.meta.url);

const { default: BarList } = await import('../../assets/components/bar-list/bar-list.vue?script');

const items = [
  { id: 'a1', title: 'Report', href: '/report' },
  { id: 'a2', title: 'Draft' },
  { title: 'Unkeyed', href: '/unkeyed' },
];

test('each item read with its id and what may be done to it', () => {
  const { vm } = vueInstance(BarList, { items, hrefOf: (item: any) => item.href, remove: () => {}, removable: (item: any) => item.id === 'a2', app: {} });

  assert.deepEqual(vm.getAgentText().map((entry: any) => [entry.part, entry.item, entry.actions]), [
    ['item:a1', 'Report', ['open']],
    ['item:a2', 'Draft', ['remove']],
    ['item:Unkeyed', 'Unkeyed', ['open']],
  ]);
});

test('an action asked of an item is the list\'s, on it', () => {
  const { vm } = vueInstance(BarList, { items, hrefOf: (item: any) => item.href, app: {} });

  assert.deepEqual(vm.getAgentPartAction('item:a1', 'open'), { action: 'open', arguments: { item: 'a1' } });
  assert.equal(vm.getAgentPartAction('item:a1', 'remove'), null);
  assert.equal(vm.getAgentPartAction('row:a1', 'open'), null);
});
