// Optional production-preview smoke test. Uses synthetic media in an isolated context.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright-core');
const url = new URL(process.env.STUDIO_URL || 'http://127.0.0.1:5196/');
if (!['localhost', '127.0.0.1'].includes(url.hostname)) throw Error('Use a local preview');

// Edge can supply an ended 2x2 video track with the default fake camera.
function movingBar(file) {
  const frames = [Buffer.from('YUV4MPEG2 W320 H240 F24:1 Ip A1:1 C420jpeg\n')];
  for (let i = 0; i < 30; i++) {
    const plane = Buffer.alloc(320 * 240, 60);
    for (let y = 0; y < 240; y++) {
      const x = 320 * y + i * 10;
      plane.fill(190, x, x + 20);
    }
    frames.push(Buffer.from('FRAME\n'), plane, Buffer.alloc((320 * 240) / 2, 115));
  }
  fs.writeFileSync(file, Buffer.concat(frames));
}

async function verify() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lift-room-'));
  const file = path.join(dir, 'camera.y4m');
  let browser;
  try {
    movingBar(file);
    browser = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || 'msedge',
      headless: true,
      args: [
        '--use-fake-device-for-media-stream',
        '--use-fake-ui-for-media-stream',
        '--use-file-for-fake-video-capture=' + file,
        '--enable-unsafe-swiftshader',
      ],
    });
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
      permissions: ['camera', 'microphone'],
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(25000);
    const button = (name) => page.getByRole('button', { name, exact: true }).first();
    const click = (name) => button(name).click();
    await page.addInitScript(() => {
      // Observe browser audio playback without sending speech to a recognizer.
      window.played = 0;
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (this instanceof HTMLAudioElement && this.src.startsWith('blob:'))
          this.addEventListener('playing', () => window.played++, { once: true });
        return play.call(this);
      };
      window.SpeechRecognition = class {
        start() {
          window.listening = true;
          window.recognizer = this;
        }
        stop() {
          window.listening = false;
        }
      };
      const readMic = AnalyserNode.prototype.getByteTimeDomainData;
      AnalyserNode.prototype.getByteTimeDomainData = function (buffer) {
        if (window.micSignal === undefined) return readMic.call(this, buffer);
        for (let i = 0; i < buffer.length; i++)
          buffer[i] = 128 + (window.micSignal ? Math.round(20 * Math.sin(i * 0.2)) : 0);
      };
    });
    await page.goto(url.href);
    const canvas = await page.locator('.lift-stage canvas').elementHandle();
    assert(await canvas.evaluate((el) => !!el.getContext('webgl2')));
    for (const [name, voice] of [
      ['Male', 'en-US-GuyNeural'],
      ['Female', 'en-US-AriaNeural'],
    ]) {
      await page.getByRole('button', { name: new RegExp('^' + name + '$', 'i') }).click();
      const playCount = await page.evaluate(() => window.played);
      const request = page.waitForResponse(
        (r) => r.url().endsWith('/api/tts') && r.request().method() === 'POST',
      );
      await click('Hear voice');
      const response = await request;
      assert(response.ok());
      assert.equal(response.request().postDataJSON().voice, voice);
      await page.waitForFunction((n) => window.played > n, playCount);
      await click('Stop');
      assert(await canvas.evaluate((el) => el.isConnected));
    }
    for (const width of [1280, 778, 390]) {
      await page.setViewportSize({ width, height: 782 });
      await page.emulateMedia({ reducedMotion: width === 390 ? 'reduce' : 'no-preference' });
      for (const i of [0, 1, 2, 0]) {
        await page
          .locator('#scene-' + i)
          .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.locator('#scene-' + i + '.in-view').waitFor();
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await page
      .getByText('How did you make the dashboard load faster?', { exact: true })
      .first()
      .waitFor();
    console.log('PASS WebGL, both voice previews, resizing, scroll and reduced motion');
    await page.goto(new URL('?view=research&page=api-keys', url).href);
    await page.getByLabel('Bank-only mode').check();
    await click('← Dashboard');
    await page.getByRole('button', { name: /Start interview/ }).click();
    await click('Next: Format');
    await page.getByRole('button', { name: /Quick warm-up/ }).click();
    await page.getByLabel(/Allow follow-up/).uncheck();
    await click('Next: Voice');
    await click('Preview Voice');
    await click('Stop preview');
    await click('Next: Resume');
    await click('Use Sample Resume');
    await click('Device check');
    await click('Check camera and mic');
    const enter = button('Enter Full-Screen Interview');
    await enter.waitFor();
    await page.locator('video').evaluate((v) => v.srcObject.getVideoTracks()[0].stop());
    await enter.click();
    await button('Retry Check').waitFor();
    assert(!(await enter.isVisible()));
    await click('Retry Check');
    await enter.click();
    await click('Answer now');
    await page.waitForFunction(() => window.listening);
    await click('Auto · on');
    await page.evaluate(() => {
      window.micSignal = true;
      const result = [{ transcript: 'I tested the service under load and measured latency' }];
      result.isFinal = true;
      window.recognizer.onresult({ resultIndex: 0, results: [result] });
    });
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      window.micSignal = false;
    });
    await page.waitForTimeout(4200);
    await button('Finish answer').waitFor();
    const autoTurn = page.waitForResponse((r) => r.url().endsWith('/api/interview/turn'));
    await click('Manual');
    assert((await autoTurn).ok());
    await page.evaluate(() => {
      delete window.micSignal;
    });
    await button('Answer now').waitFor();
    await click('Answer now');
    await page.waitForFunction(() => window.listening);
    await click('Mute microphone');
    assert.equal(await page.evaluate(() => window.listening), false);
    await click('Unmute microphone');
    await page.waitForFunction(() => window.listening);
    await page.evaluate(() => window.recognizer.onerror({ error: 'network' }));
    const draft = page.getByLabel('Typed answer');
    const answer =
      'I built an analytics dashboard with React and Python and checked response times under load.';
    await draft.fill(answer);
    await click('Replay');
    await click('Answer now');
    assert.equal(await draft.inputValue(), answer);
    console.log('PASS camera disconnect and retry, mute, fallback and replay');
    const result = page.waitForResponse((r) => r.url().endsWith('/api/interview/finish'), {
      timeout: 90000,
    });
    for (const [i, [width, height]] of [
      [390, 844],
      [1280, 720],
      [778, 782],
    ].entries()) {
      await page.setViewportSize({ width, height });
      if (i > 0) {
        await click('Answer now');
        assert.equal(await draft.inputValue(), '');
        await draft.fill(
          'I would measure request latency before and after the change and test failure cases.',
        );
      }
      await page.waitForFunction(() => {
        const rect = (s) => document.querySelector(s)?.getBoundingClientRect();
        const a = rect('.live-answer'),
          p = rect('.live-portrait'),
          d = rect('.live-dock');
        return (
          a &&
          p &&
          d &&
          (p.bottom <= a.top + 1 || p.right <= a.left + 1) &&
          a.bottom <= d.top + 1 &&
          a.right <= innerWidth
        );
      });
      await click('Submit');
    }
    const report = await (await result).json();
    assert.equal(report.question_reviews.length, 4);
    assert.equal(typeof report.overall_score, 'number');
    await page.getByText('Your debrief is ready').waitFor();
    await page.keyboard.press('Escape');
    await page.getByText('How the score adds up').waitFor();
    await click('← Dashboard');
    await page.getByRole('button', { name: /History Revisit/ }).click();
    await page
      .locator('video')
      .first()
      .evaluate(async (v) => {
        v.muted = true;
        await v.play();
      });
    await page.waitForFunction(() => {
      const video = document.querySelector('video');
      return video.currentTime > 0.5 && video.currentTime < 600 && video.videoWidth > 2;
    });
    assert(
      await page
        .locator('video')
        .first()
        .evaluate((v) => v.muted),
    );
    assert.deepEqual(errors, []);
    console.log('PASS auto/manual turn-taking, responsive turns, report and saved video playback');
  } finally {
    await browser?.close();
    fs.rmSync(file, { force: true });
    fs.rmdirSync(dir);
  }
}
verify().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
