// Screenshots the web export for the article (plan 037), and checks that the
// card follows a real mouse drag and animates back when it is released.
//
// Usage: bun run export:web && bun run screenshot
//
// Serves dist/ on a local port (/ is index.html; any other path must be a
// file in dist/), opens / in Playwright Chromium at 390x844 with device
// scale 2, and saves to the site's
// public/images/drag-a-card-with-gesture-handler/:
// - start.png, with the card at rest;
// - dragging.png, while the mouse button is still down after the drag.
// Both screenshots are the full window, so the card's position shows.
//
// The drag: the mouse presses on the card's center and first moves (20, 12)
// in 4 steps, past the distance the pointer travels before the pan gesture
// activates; the card starts following only then, so the script records the
// card's box there (A). Then the mouse moves a further (100, 60) in 10 steps,
// with the button still down, and the script records the box again (B). It
// fails unless B - A is (100, 60), within 2 px each: once the gesture is
// active, the card moves exactly as far as the pointer. It prints the lag,
// the pointer's total movement minus the card's.
// The release: from the mouse's release, the page samples the card's left
// edge on every animation frame for 600 ms. The script fails unless a sample
// lies more than 1 px from both B and the start (the card passed between
// them), and the last one is back at the start (within 1 px).
// Needs `bunx playwright install chromium` once.

import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { chromium, type Page } from 'playwright';

const WIDTH = 390;
const HEIGHT = 844;
// The moves, in CSS px: first past the pan's activation distance, then the
// drag that the check measures.
const ACTIVATE = { dx: 20, dy: 12, steps: 4 };
const DRAG = { dx: 100, dy: 60, steps: 10 };
const SAMPLE_MS = 600;
// testID renders as data-testid on web.
const CARD = '[data-testid="card"]';

const example = resolve(import.meta.dir, '..');
const dist = join(example, 'dist');
const out = resolve(example, '../../public/images/drag-a-card-with-gesture-handler');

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

type Box = { x: number; y: number; width: number; height: number };

// Waits until the card's bounding box stops changing between two checks,
// 100 ms apart, and returns it, in CSS px.
async function restingBox(page: Page): Promise<Box> {
  const card = page.locator(CARD);
  let last = '';
  for (;;) {
    await page.waitForTimeout(100);
    const box = await card.boundingBox();
    if (!box) throw new Error('the card is not on the page');
    const now = JSON.stringify(box);
    if (now === last) return box;
    last = now;
  }
}

async function save(page: Page, name: string): Promise<void> {
  const path = join(out, name);
  await page.screenshot({ path, animations: 'disabled', clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT } });
  console.log(`saved ${path} (${WIDTH}x${HEIGHT} CSS px)`);
}

// Starts sampling the card's left edge on every animation frame for
// SAMPLE_MS from the next pointerup, whenever Playwright dispatches it.
async function sampleOnRelease(page: Page): Promise<void> {
  await page.evaluate(
    ({ selector, ms }) => {
      const card = document.querySelector(selector)!;
      (window as any).release = new Promise((done) => {
        document.addEventListener(
          'pointerup',
          () => {
            const start = performance.now();
            const samples = [{ ms: 0, left: card.getBoundingClientRect().left }];
            const step = (now: number) => {
              samples.push({ ms: Math.round(now - start), left: card.getBoundingClientRect().left });
              if (now - start < ms) requestAnimationFrame(step);
              else done(samples);
            };
            requestAnimationFrame(step);
          },
          { once: true, capture: true },
        );
      });
    },
    { selector: CARD, ms: SAMPLE_MS },
  );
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

  await page.getByText('Drag me', { exact: true }).waitFor();
  const start = await restingBox(page);
  console.log(`start: left ${start.x} px, top ${start.y} px`);
  await save(page, 'start.png');

  // The drag, with the button kept down: past the activation distance (A),
  // then the measured move (B).
  const cx = start.x + start.width / 2;
  const cy = start.y + start.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + ACTIVATE.dx, cy + ACTIVATE.dy, { steps: ACTIVATE.steps });
  const a = await restingBox(page);
  console.log(`A, after the pointer moved (${ACTIVATE.dx}, ${ACTIVATE.dy}): left ${a.x} px, top ${a.y} px`);
  const px = ACTIVATE.dx + DRAG.dx;
  const py = ACTIVATE.dy + DRAG.dy;
  await page.mouse.move(cx + px, cy + py, { steps: DRAG.steps });
  const dragged = await restingBox(page);
  console.log(`B, after a further (${DRAG.dx}, ${DRAG.dy}): left ${dragged.x} px, top ${dragged.y} px`);
  const moved = { x: dragged.x - a.x, y: dragged.y - a.y };
  console.log(`  B - A: (${moved.x}, ${moved.y})`);
  console.log(`  lag: (${px - (dragged.x - start.x)}, ${py - (dragged.y - start.y)}) (the pointer moved (${px}, ${py}))`);
  if (Math.abs(moved.x - DRAG.dx) > 2 || Math.abs(moved.y - DRAG.dy) > 2) {
    throw new Error(`the card moved by (${moved.x}, ${moved.y}) from A, not (${DRAG.dx}, ${DRAG.dy})`);
  }
  await save(page, 'dragging.png');

  // The release.
  await sampleOnRelease(page);
  await page.mouse.up();
  const samples = (await page.evaluate(() => (window as any).release)) as { ms: number; left: number }[];
  const end = samples[samples.length - 1].left;
  const between = samples.filter(({ left }) => Math.abs(left - dragged.x) > 1 && Math.abs(left - start.x) > 1);
  // The sample nearest the midpoint of the two positions.
  const middle = [...between].sort(
    (a, b) => Math.abs(a.left - (start.x + dragged.x) / 2) - Math.abs(b.left - (start.x + dragged.x) / 2),
  )[0];
  console.log(`release: ${samples.length} samples over ${samples[samples.length - 1].ms} ms`);
  console.log(`  first: left ${samples[0].left} px`);
  console.log(middle ? `  middle: left ${middle.left} px at ${middle.ms} ms` : '  middle: none');
  console.log(`  end: left ${end} px (${end - start.x} px from the start)`);
  console.log(`  samples between the two positions: ${between.length}`);
  if (between.length === 0) throw new Error('the card jumped back: no sample between the dragged and start positions');
  if (Math.abs(end - start.x) > 1) throw new Error(`the card ended at left ${end} px, not ${start.x} px`);

  if (errors.length > 0) throw new Error(`errors on the page:\n${errors.join('\n')}`);
} finally {
  await browser.close();
  server.stop();
}
