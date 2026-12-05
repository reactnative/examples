// Screenshots the web export for the article (plan 037), and checks that
// "Jump to D" scrolls the list to the D section and that the D header stays
// at the top of the list while the names under it scroll.
//
// Usage: bun run export:web && bun run screenshot
//
// Serves dist/ on a local port (/ is index.html; any other path must be a
// file in dist/), opens / in Playwright Chromium at 390x844 with device
// scale 2, and saves to the site's
// public/images/group-a-list-into-sections-with-legend-list/:
// - top.png, with the list at the top and the "A" header;
// - jumped.png, right after the jump check, with the "D" header at the top
//   of the list and "Daisy" right below it.
// The list fills the window, so both screenshots are the full window.
//
// The jump: the script clicks "Jump to D" and waits until the list's scroll
// position stops changing. It fails unless the list has scrolled (offset
// over 0), the "D" header's top is within 2 px of the list's top edge, and
// the first name under D, "Daisy", has its top within 2 px of the header's
// bottom: the name sits right below the header, not under it. Then it saves
// jumped.png.
// The sticky check runs after that screenshot and saves none: the mouse
// wheel scrolls the list a further 40 CSS px. When the list has stopped,
// the script fails unless the "D" header's top is still within 2 px of the
// list's top edge, and a name under it, "Dylan", has moved up.
// Needs `bunx playwright install chromium` once.

import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { chromium, type Page } from 'playwright';

const WIDTH = 390;
const HEIGHT = 844;
const WHEEL = 40;

const example = resolve(import.meta.dir, '..');
const dist = join(example, 'dist');
const out = resolve(example, '../../public/images/group-a-list-into-sections-with-legend-list');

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

type Layout = {
  // The list's scroll offset and top edge, in CSS px.
  scrollTop: number;
  listTop: number;
  // The top and bottom of each heading and name on the page, by its text.
  boxes: Record<string, { top: number; bottom: number }>;
};

// The list is the scrolling element around the section headers. Headers
// render as role="heading"; names are the other texts inside the list.
function layout(page: Page): Promise<Layout> {
  return page.evaluate(() => {
    let list = document.querySelector('[role="heading"]');
    while (list && !['auto', 'scroll'].includes(getComputedStyle(list).overflowY)) list = list.parentElement;
    if (!list) throw new Error('no scrolling list around the headers');
    const boxes: Record<string, { top: number; bottom: number }> = {};
    for (const el of list.querySelectorAll('[dir]')) {
      const { top, bottom } = el.getBoundingClientRect();
      boxes[el.textContent ?? ''] = { top, bottom };
    }
    return { scrollTop: list.scrollTop, listTop: list.getBoundingClientRect().top, boxes };
  });
}

// Waits until the list's scroll offset and every box stop changing between
// two checks, 100 ms apart, and returns the layout.
async function settle(page: Page): Promise<Layout> {
  let last = '';
  for (;;) {
    await page.waitForTimeout(100);
    const now = await layout(page);
    const key = JSON.stringify(now);
    if (key === last) return now;
    last = key;
  }
}

function box(at: Layout, text: string) {
  const found = at.boxes[text];
  if (!found) throw new Error(`"${text}" is not in the list`);
  return found;
}

async function save(page: Page, name: string): Promise<void> {
  const path = join(out, name);
  await page.screenshot({ path, animations: 'disabled', clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT } });
  console.log(`saved ${path} (${WIDTH}x${HEIGHT} CSS px)`);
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

  await page.getByText('Aaron', { exact: true }).waitFor();
  const top = await settle(page);
  console.log(`top: scroll offset ${top.scrollTop} px, list top ${top.listTop} px, "A" header top ${box(top, 'A').top} px`);
  if (top.scrollTop !== 0 || Math.abs(box(top, 'A').top - top.listTop) > 2) {
    throw new Error('the list does not start at the top, with the "A" header');
  }
  await save(page, 'top.png');

  // The jump.
  await page.getByRole('button', { name: 'Jump to D', exact: true }).click();
  const jumped = await settle(page);
  const header = box(jumped, 'D');
  const first = box(jumped, 'Daisy');
  console.log(`jump: scroll offset ${jumped.scrollTop} px`);
  console.log(`  "D" header: top ${header.top} px, bottom ${header.bottom} px (list top ${jumped.listTop} px)`);
  console.log(`  first name under D, "Daisy": top ${first.top} px, bottom ${first.bottom} px`);
  if (!(jumped.scrollTop > 0)) throw new Error('the list did not scroll');
  if (Math.abs(header.top - jumped.listTop) > 2) {
    throw new Error(`the "D" header's top is at ${header.top} px, not at the list's top edge (${jumped.listTop} px)`);
  }
  if (Math.abs(first.top - header.bottom) > 2) {
    throw new Error(`"Daisy" starts at ${first.top} px, not at the "D" header's bottom (${header.bottom} px)`);
  }
  await save(page, 'jumped.png');

  // The sticky check.
  await page.mouse.move(WIDTH / 2, HEIGHT / 2);
  await page.mouse.wheel(0, WHEEL);
  const scrolled = await settle(page);
  const stuck = box(scrolled, 'D');
  const before = box(jumped, 'Dylan').top;
  const after = box(scrolled, 'Dylan').top;
  console.log(`sticky: scroll offset ${scrolled.scrollTop} px (${scrolled.scrollTop - jumped.scrollTop} px further)`);
  console.log(`  "D" header: top ${stuck.top} px (list top ${scrolled.listTop} px)`);
  console.log(`  "Dylan": top ${before} px -> ${after} px`);
  console.log(`  "Daisy": top ${box(scrolled, 'Daisy').top} px, bottom ${box(scrolled, 'Daisy').bottom} px`);
  if (Math.abs(stuck.top - scrolled.listTop) > 2) {
    throw new Error(`the "D" header moved to ${stuck.top} px, off the list's top edge (${scrolled.listTop} px)`);
  }
  if (!(after < before)) throw new Error(`"Dylan" did not move up: ${before} px -> ${after} px`);

  if (errors.length > 0) throw new Error(`errors on the page:\n${errors.join('\n')}`);
} finally {
  await browser.close();
  server.stop();
}
