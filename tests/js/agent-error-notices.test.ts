// Every error code this package's sources may answer an agent has a notice
// in a contract — its own, or one of the packages it builds on (the loader: its tools, its forms).
// Read as text, nothing run: see the loader's AgentErrorNotices.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codesWithoutNotice, loaderConstants } from '../../../symfony-loader/tests/js/AgentErrorNotices.ts';

const PACKAGES = new URL('../../../', import.meta.url);
const OWN = new URL('../../assets/', import.meta.url);
const BUILT_ON = ['symfony-loader'].map((name) => new URL(`${name}/assets/`, PACKAGES));

// Codes of a helper no component of the package uses: noted by the
// contracts of the components that do, in the applications.
const NOTED_WHERE_USED: Record<string, string> = {
  // AgentFormFillHelper: fills the form a create opened in a panel — Syrtis's
  // lists of messages and of templates.
  form_not_found: 'AgentFormFillHelper',
};

test('every code the design-system answers has a notice', async () => {
  const missing = await codesWithoutNotice([OWN], [OWN, ...BUILT_ON], await loaderConstants(new URL('symfony-loader/', PACKAGES)));

  for (const code of Object.keys(NOTED_WHERE_USED)) {
    delete missing[code];
  }

  assert.deepEqual(missing, {}, `Codes with no notice in a contract: ${JSON.stringify(missing, null, 2)}`);
});
