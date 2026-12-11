// Where each extension of a field stands — under the control, at its end —
// is said twice: by the server for a field it draws (symfony-forms,
// FieldExtensionInterface::getPlace()), and by the registry for a field drawn
// in the browser (FieldExtensionsHelper.ts). The two say the same thing.
// Read as text, nothing run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const FORMS = new URL('../../../symfony-forms/src/Form/FieldExtension/', import.meta.url);
const REGISTRY = new URL('../../assets/js/Helper/FieldExtensionsHelper.ts', import.meta.url);

// What an extension says when it says nothing: AbstractFieldExtension's.
const PLACE_DEFAULT = 'footer';
const PLACES: Record<string, string> = { PLACE_FOOTER: 'footer', PLACE_END: 'end', PLACE_HEADER: 'header' };

test('the server and the registry place each extension the same', async () => {
  const server: Record<string, string> = {};

  for (const file of (await readdir(FORMS)).filter((name) => name.endsWith('FieldExtension.php') && !name.startsWith('Abstract'))) {
    const source = await readFile(new URL(file, FORMS), 'utf8');
    const name = /function getName\(\): string\s*\{\s*return '([^']+)';/.exec(source)?.[1];
    const place = /function getPlace\(\): string\s*\{\s*return self::(PLACE_[A-Z]+);/.exec(source)?.[1];

    if (name) {
      server[name] = place ? PLACES[place] : PLACE_DEFAULT;
    }
  }

  const registry = Object.fromEntries(
    [...(await readFile(REGISTRY, 'utf8')).matchAll(/^\s*(\w+): \{ component: \w+, slot: '(\w+)'/gm)].map(([, name, slot]) => [name, slot])
  );

  assert.ok(Object.keys(server).length > 0, 'no extension read on the server side');
  assert.deepEqual(server, registry);
});
