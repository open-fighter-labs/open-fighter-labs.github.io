const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const url = new URL('play/index.html?mode=story', process.argv[2] || 'http://127.0.0.1:3000/');
async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--no-proxy-server', '--disable-dev-shm-usage'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(url.href);
    await p.click('#start');
    await p.waitForFunction('phase==="film" && video.readyState>=2');
    await p.click('#skip');
    await p.waitForFunction('phase==="battle"');
    // Supply each winner at the story boundary to exercise both choices deterministically.
    for (const side of [0, 1]) {
      await p.evaluate((i) => {
        duel.winner = i;
        decision();
      }, side);
      for (const choice of [0, 1]) {
        if (choice) await p.click('text=Change choice');
        const file = 'ending-' + (1 + 2 * side + choice) + '.mp4';
        const response = p.waitForResponse((r) => r.url().endsWith('/' + file));
        await p.locator('.buttons button').nth(choice).click();
        assert((await response).ok());
        await p.waitForFunction('phase==="film" && video.readyState>=2 && video.duration===12');
        await p.evaluate('video.currentTime=11.7');
        await p.waitForFunction('phase==="result"');
        const saved = p.waitForEvent('download');
        await p.click('text=Save result');
        const receipt = JSON.parse(await fs.readFile(await (await saved).path(), 'utf8'));
        assert.equal(receipt.winner, ['arin', 'tavi'][side]);
        assert.equal(receipt.decision, ['reveal', 'hide'][choice]);
        assert.equal(receipt.ending, file);
        console.log(receipt.winner, receipt.decision, file, 'passed');
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
