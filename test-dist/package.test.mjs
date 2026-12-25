// Checks the built package: run `npm run build` first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const root = new URL('../', import.meta.url);
const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
const NAMES = ['addRule', 'removeRule', 'trigger', 'useSync'];

test('every entry named in package.json is built', () => {
  for (const field of ['main', 'module', 'types']) {
    assert.ok(existsSync(new URL(pkg[field], root)), `${field}: ${pkg[field]} is missing`);
  }
});

test('require() of main gives the public functions', () => {
  const lib = createRequire(import.meta.url)(new URL(pkg.main, root).pathname);
  for (const name of NAMES) assert.equal(typeof lib[name], 'function', name);
});

test('import of the ES module gives the public functions', async () => {
  const lib = await import(new URL(pkg.module, root));
  for (const name of NAMES) assert.equal(typeof lib[name], 'function', name);
});

// Node has no "exports" field to follow here, so an ESM `import 'adax-react'`
// loads main, a CommonJS file, and only gets the names Node can see in it.
test('import of main in Node gives the named functions', async () => {
  const lib = await import(new URL(pkg.main, root));
  for (const name of NAMES) assert.equal(typeof lib[name], 'function', name);
});

test('tests and the sample app are not built into dist', () => {
  const stray = readdirSync(new URL('dist/', root)).filter((f) => ['__tests__', 'TestApp'].includes(f));
  assert.deepEqual(stray, []);
});
