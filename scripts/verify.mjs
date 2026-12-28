import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('../public/', import.meta.url));
const files = (dir) =>
  readdirSync(join(root, dir), { recursive: true, withFileTypes: true })
    .filter((item) => item.isFile())
    .map((item) => join(item.parentPath, item.name).slice(root.length).replaceAll('\\', '/'))
    .sort();
const read = (file) => readFileSync(join(root, file));
const hash = (file) => createHash('sha256').update(read(file)).digest('hex');
const json = (file) => JSON.parse(read(file).toString());
const update = process.argv.includes('--update');
const media = files('media').filter((f) => f.endsWith('.mp4'));
const game = files('play').filter((f) => f !== 'play/checksums.json');
for (const [manifest, assets, prefix] of [
  ['play/checksums.json', game, 'play/'],
  ['previews.json', media, ''],
]) {
  if (update) {
    const values = Object.fromEntries(assets.map((file) => [file.slice(prefix.length), hash(file)]));
    writeFileSync(join(root, manifest), JSON.stringify(values, null, 2) + '\n');
  }
  const entries = Object.entries(json(manifest));
  for (const [file, digest] of entries) assert.equal(hash(prefix + file), digest, 'Unmatched file ' + file);
  assert.equal(assets.length, entries.length, 'Unexpected file in ' + manifest);
}
const fighters = JSON.parse(
  read('fighters.js')
    .toString()
    .replace(/^const fighters = /, '')
    .trim()
    .replace(/;$/, ''),
);
assert.equal(new Set(fighters.map((f) => f.id)).size, 6);
for (const fighter of fighters) {
  for (const file of [
    'media/' + fighter.id + '.webp',
    'media/' + fighter.id + '.mp4',
    'play/assets/fighter-' + fighter.id + '.js',
  ])
    assert(read(file).length > 0);
}
for (let i = 1; i <= 4; i++) assert(read('play/story/ending-' + i + '.mp4').length > 0);
for (const file of files('')) {
  if (/\.(html|css|js|md|txt|vtt|json)$/.test(file))
    assert(!/decision.?crafters/i.test(read(file).toString()), 'Stale organization reference in ' + file);
}
console.log(
  'Verified ' +
    game.length +
    ' game files, ' +
    media.length +
    ' previews, six fighters and all four endings.',
);
