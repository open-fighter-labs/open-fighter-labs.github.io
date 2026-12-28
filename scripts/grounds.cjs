const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const url = process.argv[2] || 'http://127.0.0.1:3000/';
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage'],
  });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.goto(url + '#proving-grounds');
    await page.evaluate(() => document.fonts.ready);
    assert(
      !(await page.evaluate(() =>
        performance.getEntriesByType('resource').some((r) => /\.(mp4|zip)$/.test(r.name)),
      )),
    );
    for (const width of [1440, 1151, 1024, 981, 920, 831, 768, 761, 390, 320]) {
      await page.setViewportSize({ width, height: 960 });
      await page.locator('#proving-grounds').evaluate((el) => el.scrollIntoView());
      const overflow = await page.evaluate(() =>
        [...document.querySelectorAll('.bar, nav a, .github, #proving-grounds *')]
          .filter(
            (el) =>
              el.getBoundingClientRect().right > innerWidth + 1 ||
              (el.scrollWidth > el.clientWidth + 2 && el.clientWidth),
          )
          .map((el) => el.outerHTML.slice(0, 70)),
      );
      assert.deepEqual(overflow, [], 'Overflow at ' + width + ' ' + overflow.join(' '));
      if (process.env.SAVE_REVIEW && [1440, 390].includes(width))
        await page.screenshot({ path: process.env.SAVE_REVIEW + width + '.jpg' });
    }
    for (const route of ['', '#tavi', '#genpaku', '#guide']) {
      assert.equal(await page.locator('#fightcheck a[href="fightcheck/' + route + '"]').count(), 1);
    }
    await page.click('.menu');
    assert(await page.locator('nav a[href="fightcheck/"]').isVisible());
    await page.click('nav a[href="#proving-grounds"]');
    for (const id of ['arin-09', 'arin-08', 'arin-05', 'tavi']) {
      await page.click('[data-clip="' + id + '"]');
      await page.waitForFunction((id) => {
        const v = document.querySelector('#replay');
        return v.currentSrc.endsWith(id + '.mp4') && v.currentTime > 0 && !v.paused;
      }, id);
      assert.equal(await page.locator('#replays [aria-pressed=true]').count(), 1);
      assert.equal(
        await page.locator('#replay-download').evaluate((a) => a.href),
        new URL('grounds/' + id + '.mp4', url).href,
      );
      console.log(id, 'playing');
    }
    await page.click('#watch');
    await page.waitForFunction(() => document.querySelector('#replay').paused);
    await page.keyboard.press('Escape');
    await page.locator('.bench summary').last().click();
    await page.click('.bench a[href$="first-scan.html"]');
    assert.equal(await page.locator('article').count(), 6);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
