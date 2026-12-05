// Screenshots the web export for the article (plan 037), and checks that the
// thumb moves through the space between its two positions.
//
// Usage: bun run export:web && bun run screenshot
//
// Serves dist/ on a local port (/ is index.html; any other path must be a
// file in dist/), opens / in Playwright Chromium at 390x844 with device
// scale 2, and saves to the site's
// public/images/animate-a-toggle-with-reanimated-css-transitions/:
// - off.png, with the three toggles off;
// - on.png, after clicking "Dark mode", then "Notifications".
// Each screenshot keeps the full width and is cropped 16 CSS px below the
// last row. Before each one, the script waits until nothing moves, and
// checks that each row's aria-checked attribute and its thumb's position
// match the toggles that should be on.
//
// The motion check runs between the two: from the click on "Dark mode", the
// page samples the thumb's left edge on every animation frame for 600 ms.
// The script fails unless a sample lies more than 1 px from both the start
// and the end (the thumb passed between them), the end is 20 px (within
// 1 px) right of the start, and the track's background color changed.
// Needs `bunx playwright install chromium` once.

import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { chromium, type Page } from 'playwright';

const WIDTH = 390;
const HEIGHT = 844;
const MARGIN = 16;
// The thumb's travel, in CSS px (TRAVEL in src/Toggle.tsx).
const TRAVEL = 20;
const SAMPLE_MS = 600;
const LABELS = ['Notifications', 'Dark mode', 'Autoplay videos'];
// testID renders as data-testid on web. The thumb's parent is the track.
const THUMB = '[data-testid="Dark mode-thumb"]';

const example = resolve(import.meta.dir, '..');
const dist = join(example, 'dist');
const out = resolve(example, '../../public/images/animate-a-toggle-with-reanimated-css-transitions');

// The screenshots belong to the site's article, so this script runs only in
// the site's repo; the public copy of the examples has no `_posts/`.
if (!existsSync(resolve(example, '../../_posts'))) {
  console.error('This script writes into the site repo (public/images/); it does not run in a copy of the example.');
  process.exit(1);
}

if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/index.html is missing: run `bun run export:web` first.');
  process.exit(1);
}
mkdirSync(out, { recursive: true });

const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  fetch(request) {
    const pathname = decodeURIComponent(new URL(request.url).pathname);
    if (pathname === '/') return new Response(Bun.file(join(dist, 'index.html')));
    const path = resolve(dist, '.' + pathname);
    const isFile = path.startsWith(dist + sep) && existsSync(path) && statSync(path).isFile();
    if (isFile) return new Response(Bun.file(path));
    console.warn(`404 ${pathname}`);
    return new Response('Not found', { status: 404 });
  },
});

// Every thumb's left edge and every track's background color, as one string.
function snapshot(page: Page): Promise<string> {
  return page.evaluate(() =>
    [...document.querySelectorAll('[data-testid$="-thumb"]')]
      .map((thumb) => `${thumb.getBoundingClientRect().left} ${getComputedStyle(thumb.parentElement!).backgroundColor}`)
      .join('; '),
  );
}

// Waits until nothing moves or changes color between two checks, 100 ms
// apart.
async function settle(page: Page): Promise<void> {
  let last = '';
  for (;;) {
    await page.waitForTimeout(100);
    const now = await snapshot(page);
    if (now === last) return;
    last = now;
  }
}

// Checks that exactly the given toggles are on: each row's aria-checked
// attribute is "true" for them and "false" for the others, and their thumbs
// rest at translateX 20, the others at 0.
async function expectOn(page: Page, on: string[]): Promise<void> {
  for (const label of LABELS) {
    const isOn = on.includes(label);
    const checked = await page.getByRole('switch', { name: label, exact: true }).getAttribute('aria-checked');
    if (checked !== String(isOn)) throw new Error(`"${label}": aria-checked is ${checked}, not ${isOn}`);
    const x = await page
      .locator(`[data-testid="${label}-thumb"]`)
      .evaluate((thumb) => new DOMMatrix(getComputedStyle(thumb).transform).m41);
    const expected = isOn ? TRAVEL : 0;
    if (x !== expected) throw new Error(`"${label}": the thumb rests at translateX ${x}, not ${expected}`);
  }
  console.log(`on: ${on.length > 0 ? on.join(', ') : 'none'} (aria-checked and thumbs match)`);
}

// Saves the full width, down to 16 CSS px below the last row.
async function save(page: Page, name: string): Promise<void> {
  const bottom = await page.evaluate(() =>
    Math.max(0, ...[...document.querySelectorAll('[role="switch"]')].map((row) => row.getBoundingClientRect().bottom)),
  );
  if (bottom === 0) throw new Error(`${name}: no row on the page`);
  const height = Math.ceil(bottom + MARGIN);
  const path = join(out, name);
  await page.screenshot({ path, animations: 'disabled', clip: { x: 0, y: 0, width: WIDTH, height } });
  console.log(`saved ${path} (${WIDTH}x${height} CSS px)`);
}

type Motion = { samples: { ms: number; left: number }[]; colorBefore: string; colorAfter: string };

// Clicks "Dark mode" and returns the thumb's left edge, sampled on every
// animation frame for SAMPLE_MS from the click, with the track's color
// before the click and at the end.
async function sampleMotion(page: Page): Promise<Motion> {
  // The listener starts sampling at the click itself, whenever Playwright
  // dispatches it.
  await page.evaluate(
    ({ selector, ms }) => {
      const thumb = document.querySelector(selector)!;
      const track = thumb.parentElement!;
      const colorBefore = getComputedStyle(track).backgroundColor;
      (window as any).motion = new Promise((done) => {
        document.addEventListener(
          'pointerdown',
          () => {
            const start = performance.now();
            const samples = [{ ms: 0, left: thumb.getBoundingClientRect().left }];
            const step = (now: number) => {
              samples.push({ ms: Math.round(now - start), left: thumb.getBoundingClientRect().left });
              if (now - start < ms) requestAnimationFrame(step);
              else done({ samples, colorBefore, colorAfter: getComputedStyle(track).backgroundColor });
            };
            requestAnimationFrame(step);
          },
          { once: true, capture: true },
        );
      });
    },
    { selector: THUMB, ms: SAMPLE_MS },
  );
  await page.getByRole('switch', { name: 'Dark mode', exact: true }).click();
  return page.evaluate(() => (window as any).motion as Promise<Motion>);
}

function checkMotion({ samples, colorBefore, colorAfter }: Motion): void {
  const start = samples[0].left;
  const end = samples[samples.length - 1].left;
  const between = samples.filter(({ left }) => Math.abs(left - start) > 1 && Math.abs(left - end) > 1);
  // The sample nearest the midpoint of the two positions.
  const middle = [...between].sort(
    (a, b) => Math.abs(a.left - (start + end) / 2) - Math.abs(b.left - (start + end) / 2),
  )[0];

  console.log(`motion: ${samples.length} samples over ${samples[samples.length - 1].ms} ms`);
  console.log(`  start: left ${start} px`);
  console.log(middle ? `  middle: left ${middle.left} px at ${middle.ms} ms` : '  middle: none');
  console.log(`  end: left ${end} px (${end - start} px right of the start)`);
  console.log(`  samples between the two positions: ${between.length}`);
  console.log(`  track color: ${colorBefore} -> ${colorAfter}`);

  if (between.length === 0) throw new Error('the thumb jumped: no sample between its start and end positions');
  if (Math.abs(end - start - TRAVEL) > 1) throw new Error(`the thumb moved ${end - start} px, not ${TRAVEL} px`);
  if (colorAfter === colorBefore) throw new Error(`the track's background color stayed ${colorBefore}`);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 2,
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(server.url.href);

  await page.getByText('Autoplay videos', { exact: true }).waitFor();
  await settle(page);
  await expectOn(page, []);
  await save(page, 'off.png');

  checkMotion(await sampleMotion(page));

  await page.getByRole('switch', { name: 'Notifications', exact: true }).click();
  await settle(page);
  await expectOn(page, ['Notifications', 'Dark mode']);
  await save(page, 'on.png');

  if (errors.length > 0) throw new Error(`errors on the page:\n${errors.join('\n')}`);
} finally {
  await browser.close();
  server.stop();
}
