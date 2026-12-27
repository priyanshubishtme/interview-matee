// Optional local browser regression checks. See docs/REVIEW.md for prerequisites.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright-core');
const base = process.env.STUDIO_URL || 'http://127.0.0.1:5196/';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname))
  throw Error('Use a local preview');

async function verify() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'msedge',
    headless: true,
  });
  try {
    const page = await browser.newPage({ viewport: { width: 778, height: 782 } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.setDefaultTimeout(9000);
    async function open(view) {
      await page.goto(new URL('?view=' + view, base).href);
      await page.locator('main').first().waitFor();
    }
    const button = (name) => page.getByRole('button', { name, exact: true }).first();
    await open('research');
    await page.getByLabel('Search research').fill('data flow');
    await page.getByText('How your data moves').click();
    await page.getByText('Where your data goes').first().waitFor();
    await page.reload();
    await page.getByText('Where your data goes').first().waitFor();
    await button('← Dashboard').click();
    await page.getByText('Your preparation dashboard').waitFor();
    console.log('PASS research deep link, reload and dashboard');

    const nav = page.getByRole('navigation', { name: 'Workspace navigation' });
    const study = page.getByRole('region', { name: 'Practice timer' });
    await button('5 minutes').click();
    await button('Start timer').click();
    await study.getByText(/^04:[0-5][0-9]$/).waitFor();
    await button('Pause').click();
    const paused = await study.getByRole('timer').textContent();
    await page.reload();
    assert.equal(await study.getByRole('timer').textContent(), paused);
    await button('Resume').click();
    await nav.getByText('Question prep').click();
    await page.getByTitle('Open practice timer').waitFor();
    const areas = page.getByRole('navigation', { name: 'Practice areas' });
    assert.equal(await areas.getByRole('combobox').count(), 0);
    for (const [name, section] of [
      ['Companies', 'companies'],
      ['Speaking guide', 'companies-speaking'],
      ['Cheat sheet', 'aptitude-cheat'],
      ['Question list', 'aptitude-list'],
    ]) {
      await areas.getByText(name, { exact: true }).click();
      assert.equal(new URL(page.url()).searchParams.get('page'), section);
    }
    await page.reload();
    await areas.locator('[aria-current=page]').filter({ hasText: 'Question list' }).waitFor();
    await page.getByTitle('Open practice timer').click();
    await button('Pause').waitFor();
    await button('Reset timer').click();
    assert.equal(await study.getByRole('timer').textContent(), '05:00');
    await page.evaluate(() => {
      sessionStorage.setItem(
        'study-clock',
        JSON.stringify({ minutes: 5, left: 300, until: Date.now() - 1 }),
      );
      localStorage.setItem(
        'interviewmate_profile_v1',
        JSON.stringify({
          sessions: [40, null, 0, 70].map((overall, i) => ({
            session_id: String(i),
            role: 'Sample role',
            overall,
            date: new Date().toISOString(),
          })),
        }),
      );
    });
    await page.reload();
    await button('Restart').waitFor();
    assert.equal(await study.getByRole('timer').textContent(), '00:00');
    const bars = page.locator('.score-bars button');
    assert.equal(await bars.count(), 3);
    await bars.nth(1).click();
    await page.getByText(/Sample role .* 0\/100/).waitFor();
    for (const width of [320, 390, 778, 1101, 1280]) {
      await page.setViewportSize({ width, height: 782 });
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'Dashboard overflow at ' + width,
      );
    }
    await page.setViewportSize({ width: 778, height: 782 });
    await button('Reset timer').click();
    await page.evaluate(() => localStorage.removeItem('interviewmate_profile_v1'));
    console.log(
      'PASS study timer, direct prep routes, unscored sessions, zero scores and responsive dashboard',
    );

    await open('assessments');
    await page.getByText(/306 matches/).waitFor();
    await page.getByLabel('All types').selectOption('Coding');
    const skills = await page.getByLabel('All skills').locator('option').allTextContents();
    assert(!skills.some((s) => s.startsWith('Ages')));
    assert.equal(
      skills.slice(1).reduce((n, s) => n + Number(s.match(/[(]([0-9]+)[)]/)[1]), 0),
      22,
    );
    await page.getByLabel('All skills').selectOption('Arrays and sorting');
    await button('Preview').click();
    const rect = await page.locator('dialog').boundingBox();
    assert(Math.abs(rect.y * 2 + rect.height - 782) < 2);
    await button('Close').click();
    await button('Add').click();
    await page.getByText('Draft assessment (1/25)', { exact: false }).waitFor();
    console.log('PASS filter counts, preview alignment and draft');

    await open('questions&page=aptitude');
    await page.getByLabel('Filter by topic').selectOption('Ages');
    await button('Configure timed test →').click();
    await page.waitForURL(/view=tests/);
    await page.reload();
    const topic = page.locator('main form select').first();
    assert.equal(await topic.inputValue(), 'Ages');
    const [room] = await Promise.all([
      page.waitForEvent('popup'),
      button('Prepare test →').click(),
    ]);
    await room.getByRole('button', { name: 'Start test' }).click();
    await room.getByText('Flag for review').waitFor();
    await button('← Dashboard').click();
    await page.getByRole('button', { name: /^Resume test/ }).waitFor();
    await room.close();
    await page.getByRole('button', { name: /^Resume test/ }).click();
    await page.getByText('Flag for review').waitFor();
    const deadline = await page.evaluate(() => {
      const paper = JSON.parse(localStorage.getItem('private-test'));
      return JSON.parse(localStorage.getItem('assessment-attempt-' + paper.id)).deadline;
    });
    await page.clock.setFixedTime(new Date(deadline + 100));
    await page.reload();
    await button('Choose another test').waitFor();
    console.log('PASS resume private paper and auto-submit expired timer on reload');
    console.log('PASS aptitude topic carried into timed setup and new tab');

    await open('questions&page=companies-resources');
    for (const company of ['TCS', 'Infosys']) {
      await page.getByLabel('Find resources').fill(company);
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        button('Download workbook').click(),
      ]);
      assert.match(file.suggestedFilename(), new RegExp(company + '.*pdf$', 'i'));
      assert.equal(await file.failure(), null);
    }
    console.log('PASS company workbook downloads');

    await open('setup');
    for (const name of ['Next: Format', 'Next: Voice', 'Next: Resume', 'Use Sample Resume'])
      await button(name).click();
    await page.getByText('Aarav Sharma', { exact: true }).first().waitFor();
    await button('Upload file').click();
    await page.locator('input[type=file]').setInputFiles({
      name: 'broken.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from('invalid DOCX test'),
    });
    await page.getByText(/Upload failed/).waitFor();
    assert(!(await button('Device check').isEnabled()));
    await page.reload();
    await page.getByText(/Upload failed/).waitFor();
    assert(!(await button('Device check').isEnabled()));
    await page.getByRole('button', { name: /Keep previous resume/ }).click();
    assert(await button('Device check').isEnabled());
    await button('Device check').click();
    assert.equal(await page.locator('dialog li').count(), 6);
    console.log('PASS invalid replacement blocked, explicit recovery and rules');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
verify().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
