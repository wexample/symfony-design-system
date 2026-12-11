import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./hooks.mjs', import.meta.url);

const { agentTableRowFind } = await import('../../assets/js/Helper/AgentTableRowHelper.ts');

const rows = [
  { row: 'k1', name: 'project_cover', title: 'Project cover', state: 'Active', actions: ['Edit'] },
  { row: 'k2', name: 'project_brief', title: 'Project brief', state: 'Active' },
  { row: 'k3', name: 'ldp_report', title: 'LDP report', state: 'Draft' },
];
const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (error: any) {
    return { code: error.code, facts: error.facts };
  }

  return null;
};

// A string is the key, nothing else: a row is never guessed from its words.
test('a row designated by its key', () => {
  assert.equal(agentTableRowFind(rows, 'k2'), 'k2');
  assert.equal(code(() => agentTableRowFind(rows, 'Project cover'))?.code, 'row_not_shown');
});

// Searched in every cell, not the first column only.
test('a row searched by the words of any cell', () => {
  assert.equal(agentTableRowFind(rows, { search: ['Project cover'] }), 'k1');
  assert.equal(agentTableRowFind(rows, { search: ['project_cover'] }), 'k1');
  assert.equal(agentTableRowFind(rows, { search: ['Draft'] }), 'k3');
});

// Several rows holding the words: said with them, nothing done.
test('a search several rows answer is not settled', () => {
  const error = code(() => agentTableRowFind(rows, { search: ['Active'] }));

  assert.equal(error?.code, 'row_search_shared');
  assert.equal(error?.facts.count, 2);
  assert.deepEqual(error?.facts.rows.map((row: any) => row.row), ['k1', 'k2']);
  assert.equal('actions' in error?.facts.rows[0], false);
});

// A slip is named, never acted on; `strict` does not look for one.
test('a row a slip off is named, not taken', () => {
  const error = code(() => agentTableRowFind(rows, { search: ['LPD'] }));

  assert.equal(error?.code, 'row_search_near');
  assert.deepEqual(error?.facts.rows.map((row: any) => [row.row, row.near]), [['k3', 'ldp']]);
  assert.equal(code(() => agentTableRowFind(rows, { search: ['LPD'], strict: true }))?.code, 'row_not_found');
});

test('a search holding no words', () => {
  assert.equal(code(() => agentTableRowFind(rows, { search: [] }))?.code, 'row_search_empty');
  assert.equal(code(() => agentTableRowFind(rows, { search: ['Nothing here'] }))?.code, 'row_not_found');
});
