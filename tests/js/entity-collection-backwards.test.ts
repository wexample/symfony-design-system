// A collection read backwards, its last page first, that grows while it is
// held: what filled the page last read, and the pages begun since, are read
// with the new last one — a repository standing in for the api.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { vueInstance } from './vue-instance.ts';

register('./hooks.mjs', import.meta.url);

const { default: Mixin } = await import('../../assets/js/Vue/AbstractEntityCollectionVueMixin.ts');

const LENGTH = 3;

function mount(total: number) {
  const lines = { total };
  const asked: number[] = [];
  const { vm } = vueInstance({}, {}, [Mixin]);
  vm.pageLength = LENGTH;
  vm.startsAtLastPage = () => true;
  vm.getEntityRepository = () => ({
    async fetchListPaginated({ page }: { page: number }) {
      asked.push(page);
      const pagesCount = Math.ceil(lines.total / LENGTH);
      const read = page < 0 ? pagesCount + page : page;
      const items = Array.from({ length: lines.total }, (value, index) => ({ id: index + 1, absorb() {} }))
        .slice(read * LENGTH, read * LENGTH + LENGTH);

      return { items, pagination: { page: read, length: LENGTH, total: lines.total, pagesCount } };
    },
  });

  return { vm, lines, asked, ids: () => vm.entities.map((entity: any) => entity.id) };
}

test('opened, it holds its last page alone', async () => {
  const { vm, asked, ids } = mount(5);
  await vm.readEntitiesCollection();

  assert.deepEqual(ids(), [4, 5]);
  assert.deepEqual(asked, [-1]);
});

test('grown within its last page, that page is all it asks for', async () => {
  const { vm, lines, asked, ids } = mount(5);
  await vm.readEntitiesCollection();
  lines.total = 6;
  await vm.readEntitiesCollection({ silent: true });

  assert.deepEqual(ids(), [4, 5, 6]);
  assert.deepEqual(asked, [-1, -1]);
});

test('grown by several pages, no row between them is missed', async () => {
  const { vm, lines, asked, ids } = mount(5);
  await vm.readEntitiesCollection();
  lines.total = 10;
  await vm.readEntitiesCollection({ silent: true });

  assert.deepEqual(ids(), [4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(asked, [-1, -1, 1, 2]);
});
