import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const dir = process.argv[2];
assert(dir, 'Provide the extracted review directory');
const root = fileURLToPath(new URL('../public/', import.meta.url));
for (const [base, manifest] of [
  ['play', 'checksums.json'],
  ['', 'previews.json'],
]) {
  const files = JSON.parse(readFileSync(join(root, base, manifest), 'utf8'));
  for (const [name, digest] of Object.entries(files)) {
    const valid = base
      ? /^(assets\/(fighter-[a-z]+|roster)\.js|story\/(opening|ending-[1-4])\.mp4)$/
      : /^media\/[a-z]+\.mp4$/;
    if (!valid.test(name)) continue;
    const target = join(root, base, name);
    if (existsSync(target)) continue;
    const data = readFileSync(join(dir, 'public', base, name));
    assert.equal(createHash('sha256').update(data).digest('hex'), digest, name);
    writeFileSync(target, data, { flag: 'wx' });
    console.log('Restored ' + name);
  }
}
await import('./verify.mjs');
