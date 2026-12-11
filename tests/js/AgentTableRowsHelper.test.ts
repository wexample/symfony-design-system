import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agentTableNumber, agentTableRows } from '../../assets/js/Helper/AgentTableRowsHelper.ts';

const rows = [
  { row: '0', title: 'FIBA', scenarios: '76', artifacts: '5' },
  { row: '1', title: 'LDP Production Planning', scenarios: '3', artifacts: '1,985,318' },
  { row: '2', title: 'Kinexon', scenarios: '2', artifacts: '0' },
];
const key = (column: string) => column;

// A number read as the reader reads it: thousands apart, a unit beside.
test('the number a cell shows', () => {
  assert.equal(agentTableNumber('1,985,318'), 1985318);
  assert.equal(agentTableNumber('2.61 USD'), 2.61);
  assert.equal(agentTableNumber('42 %'), 42);
  assert.equal(agentTableNumber('-3'), -3);
  assert.equal(agentTableNumber('none'), null);
});

// « More than 5 » read by the table, never counted by whoever asks.
test('rows kept by the bounds of their number', () => {
  assert.deepEqual(agentTableRows(rows, { column: 'scenarios', at_least: 6 }, key).rows.map((row) => row.title), ['FIBA']);
  assert.deepEqual(agentTableRows(rows, { column: 'scenarios', at_most: 3 }, key).rows.map((row) => row.title), ['LDP Production Planning', 'Kinexon']);
  assert.equal(agentTableRows(rows, { column: 'artifacts', at_least: 1000, at_most: '2000000' }, key).count, 1);
});

test('rows kept by the words of a cell, as before', () => {
  assert.deepEqual(agentTableRows(rows, { column: 'title', contains: 'ldp' }, key).rows.map((row) => row.row), ['1']);
  assert.equal(agentTableRows(rows, undefined, key).count, 3);
});
