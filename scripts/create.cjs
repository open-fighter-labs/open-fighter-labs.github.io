const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const url = process.argv[2] || 'http://127.0.0.1:3000/';
const save = process.env.SAVE_REVIEW;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--no-proxy-server', '--disable-dev-shm-usage'],
  });
  try {
    for (const width of [1440, 390, 768, 320]) {
      const mobile = width < 761;
      const page = await browser.newPage({
        viewport: { width, height: 920 },
        hasTouch: mobile,
        isMobile: mobile,
        reducedMotion: 'reduce',
      });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
      const click = (s) => page.locator(s).click({ timeout: 5000 });
      const shot = async (name) => {
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(200);
        if (save) await page.screenshot({ path: save + '-' + width + '-' + name + '.jpg', quality: 90 });
        assert(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          name + ' overflow ' + width,
        );
      };
      await page.goto(url);
      await shot('home');
      if (mobile) await click('.menu');
      await click('nav a[href="#create"]');
      await shot('fighter');
      await page.fill('#concept', 'My own original test fighter.');
      await click('[data-view=art]');
      assert((await page.locator('#prompt-view textarea').inputValue()).includes('original test fighter'));
      await click('#prompt-view .close');
      await page.setInputFiles('#upload', 'public/play/assets/stage.png');
      await page.waitForSelector('#reset-art', { state: 'visible' });
      await click('#reset-art');
      await click('.switch button:last-child');
      await shot('game');
      await click('[data-view=story]');
      assert.match(await page.locator('#prompt-view textarea').inputValue(), /exactly 6/);
      await page.keyboard.press('Escape');
      if (width === 1440) {
        for (const win of [0, 1])
          for (const decision of [0, 1]) {
            await page.selectOption('#winner', String(win));
            await page.selectOption('#choice', String(decision));
            await click('#watch-route');
            await page.waitForFunction('document.querySelector("#outcome video").readyState>=2');
            assert(
              (await page.locator('#outcome video').getAttribute('src')).endsWith(
                'ending-' + (1 + win * 2 + decision) + '.mp4',
              ),
            );
            await click('#change-ending');
          }
      }
      await click('#import summary');
      await page.fill('#reply', '{}');
      await click('#read-story');
      assert.match(await page.locator('#message').innerText(), /roster/);
      await click('#sample');
      assert.equal(await page.locator('#results p').count(), 4);
      const saved = page.waitForEvent('download');
      await click('#save');
      const download = await saved;
      const content = JSON.parse(await fs.readFile(await download.path(), 'utf8'));
      assert.equal(content.review, 'draft');
      if (save && width === 1440) await download.saveAs(save + '-draft.json');
      await click('#draft-roster button:nth-child(2)');
      assert.match(await page.inputValue('#concept'), /Tavi Rook.*Carry Through/);
      await click('.make');
      assert(await page.locator('#story').isVisible());
      const fresh = await page.evaluate(() => JSON.parse(JSON.stringify(example.reply)));
      fresh.roster = fresh.roster.slice(0, 2);
      fresh.title = '<b>Rain</b>';
      await page.selectOption('#cast-size', '2');
      await page.fill('#reply', JSON.stringify(fresh));
      await click('#read-story');
      assert.equal(
        await page
          .locator('#draft-title')
          .innerText()
          .then((s) => s.toLowerCase()),
        '<b>rain</b>',
      );
      assert.equal(await page.locator('#draft-title b').count(), 0);
      assert.equal(await page.locator('#draft-roster button').count(), 2);
      assert.deepEqual(errors, []);
      console.log(width, 'passed');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
