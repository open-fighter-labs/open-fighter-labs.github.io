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
const grounds = files('grounds').filter((f) => /\.(mp4|zip)$/.test(f));
assert.deepEqual(
  grounds,
  ['arin-05.mp4', 'arin-08.mp4', 'arin-09.mp4', 'od_arin.zip', 'od_tavi.zip', 'tavi.mp4'].map(
    (name) => 'grounds/' + name,
  ),
  'Expected four replays and two fighter packs',
);
const game = files('play').filter((f) => f !== 'play/checksums.json');
for (const [manifest, assets, prefix] of [
  ['grounds/checksums.json', grounds, 'grounds/'],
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
for (const [id, wins, combo, power] of [
  ['arin', 6, 16, 8],
  ['tavi', 5, 14, 9],
]) {
  const { settings, profile, rounds, summary } = json('grounds/' + id + '.json');
  assert.equal(settings.opponent, 'Kung Fu Man');
  assert.equal(profile.id, id);
  const [scan] = json('grounds/' + id + '-scan.json').fighters;
  assert.deepEqual(scan.files, json('grounds/' + id + '.json').fighterFiles);
  assert.equal(scan.sprites.throw, 11);
  assert.equal(scan.warnings.length, id === 'arin' ? 2 : 0);
  assert.equal(rounds.length, 10);
  assert.equal(rounds.filter((r) => r.side === 1).length, 5);
  assert(rounds.every((r) => r.ai[0] === 8 && r.ai[1] === 8));
  assert.deepEqual(
    [summary.wins, summary.losses, summary.maxCombo, summary.powerUps],
    [wins, 10 - wins, combo, power],
  );
}
for (const file of files('')) {
  if (/\.(html|css|js|md|txt|vtt|json)$/.test(file))
    assert(!/decision.?crafters/i.test(read(file).toString()), 'Stale organization reference in ' + file);
}
console.log(
  'Verified ' +
    game.length +
    ' game files, ' +
    media.length +
    ' previews, six fighters, four endings, four replays and two fighter ZIPs.',
);
