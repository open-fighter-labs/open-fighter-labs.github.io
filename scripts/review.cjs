const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const url = process.argv[2] || 'http://127.0.0.1:3000/';
async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage'],
  });
  const errors = [];
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 860 }, reducedMotion: 'reduce' });
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
    const click = (selector) => p.locator(selector).click();
    const wait = (expression) => p.waitForFunction(expression, null, { timeout: 20000 });
    const video = async (selector) =>
      p.locator(selector).evaluate(async (v) => {
        if (v.readyState < 2)
          await new Promise((resolve, reject) => {
            v.onloadeddata = resolve;
            v.onerror = reject;
          });
        if (v.paused) await v.play();
        return v.duration;
      });
    await p.goto(url);
    assert.equal(await p.locator('.fighter').count(), 6);
    assert(
      !(await p.evaluate(() =>
        performance.getEntriesByType('resource').some((e) => /\.mp4|fighter-\w+\.js/.test(e.name)),
      )),
    );
    await click('#watch');
    const length = await video('#film video');
    assert(length > 43);
    await wait('document.querySelector("#film video").textTracks[0]?.cues?.length===8');
    await p.keyboard.press('Escape');
    await click('.arin');
    for (let i = 0; i < 6; i++) {
      await wait('document.querySelector("#profile video").readyState>=2');
      assert((await video('#profile video')) > 12);
      const id = await p.evaluate('fighters[active].id');
      assert((await p.locator('#choose').getAttribute('href')).endsWith('fighter=' + id));
      await click('.cycle button:last-child');
    }
    await click('#profile .close');
    console.log('Home, captions, six combat previews and launch links passed');
    await click('.tavi');
    await click('#choose');
    await wait('mode===1 && phase==="pick"');
    assert.deepEqual(await p.evaluate('selected.map(i=>roster[i].id)'), ['tavi', 'arin']);
    await click('#start');
    await wait('phase==="battle"');
    await p.keyboard.press('Escape');
    await wait('paused');
    await click('.logo');
    await click('#fighters .link');
    await wait('mode===2 && phase==="battle"');
    await p.evaluate('for(let i=0;i<35000&&phase!=="result";i++)step()');
    await wait('phase==="result"');
    console.log('Fighter choice, CPU battle, pause, game navigation, Watch result passed');
    await click('.logo');
    await click('.actions a');
    await wait('mode===1&&phase==="pick"');
    await click('nav button:first-child');
    await click('#start');
    await wait('phase==="battle" && mode===0');
    await p.keyboard.down('d');
    await p.keyboard.down('ArrowLeft');
    await p.waitForTimeout(350);
    await p.keyboard.up('d');
    await p.keyboard.up('ArrowLeft');
    await wait('duel.players[0].x>450&&duel.players[1].x<835');
    await click('.logo');
    await click('#lab article:last-child .visual');
    await wait('mode===3&&phase==="pick"');
    await click('#start');
    await wait('phase==="film"&&video.readyState>=2');
    await click('#skip');
    await wait('phase==="battle"');
    await p.evaluate('for(let i=0;i<9800&&phase!=="choice";i++)step()');
    await wait('phase==="choice"');
    await click('.buttons button:first-child');
    await wait('phase==="film"&&video.readyState>=2&&video.duration===12');
    await click('#skip');
    await wait('phase==="result"');
    console.log('Two-player movement, story, choice, ending and result passed');
    await p.close();
    for (const width of [320, 390, 760, 768, 1024, 1440, 1920]) {
      const tab = await browser.newPage({
        viewport: { width, height: 844 },
        isMobile: width <= 760,
        hasTouch: width <= 760,
        reducedMotion: 'reduce',
      });
      await tab.goto(url);
      await tab.evaluate(() => document.fonts.ready);
      assert(
        await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'overflow ' + width,
      );
      if (width <= 760) {
        await tab.click('.menu');
        await tab.click('nav a[href="#fighters"]');
        await tab.click('.lumi');
        await tab.waitForSelector('#profile[open]');
        await tab.click('#choose');
        // The start button is in the initial HTML. Fighter tiles appear once the roster is ready.
        await tab.waitForSelector('#grid .tile');
        await tab.waitForSelector('#start');
        assert(await tab.evaluate('roster[selected[0]].id==="lumi"'));
        if (width === 390) {
          await tab.click('#start');
          await tab.waitForFunction('phase==="battle"');
          assert(await tab.locator('#touch').isVisible());
        }
      }
      await tab.close();
    }
    assert.deepEqual(errors, []);
    console.log('Responsive checks from 320px to 1920px, mobile navigation and touch controls passed');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
