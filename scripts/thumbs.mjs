/*
 * Draws the small pictures in the parts list from the project's own 3D models.
 * Run it against a running copy of the site after a model changes:  node scripts/thumbs.mjs [part ids]
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const base = process.env.BASE_URL ?? 'http://localhost:3000';
const src = readFileSync('src/data/hardware.ts', 'utf8');
const all = [...src.matchAll(/id: '([a-z0-9-]+)', name:/g)].map((m) => m[1]);
const ids = process.argv.length > 2 ? process.argv.slice(2) : all;
const W = 128, H = 96;
await mkdir('public/parts', { recursive: true });
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'chrome' });
async function draw(theme, list) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.addInitScript((t) => localStorage.setItem('pc-academy-settings', JSON.stringify({ state: { theme: t, quality: 'high', motion: 'reduced', rgb: 'off' }, version: 1 })), theme);
  let ready = false;
  for (const id of list) {
    // Switching inside the page keeps the compiled shaders, which is much faster than loading it again.
    const inPage = ready && await page.evaluate((v) => {
      const model = document.querySelector('[data-testid=model]');
      return !!model && [...model.options].some((o) => o.value === v);
    }, id);
    if (inPage) await page.getByTestId('model').selectOption(id); else { await page.goto(`${base}/explorer?part=${id}`); await page.addStyleTag({ content: '[data-testid=explorer-stage] *:not(canvas):not(:has(canvas)){visibility:hidden!important}' }); }
    ready = true;
    const stage = page.getByTestId('explorer-stage'); await stage.locator('canvas[data-ready]').waitFor({ timeout: 30_000 }); await page.waitForTimeout(900);
    const box = await stage.locator('canvas').boundingBox(); const h = Math.min(box.height, box.width * 0.75) * 0.9; const w = (h * W) / H;
    const png = await page.screenshot({ clip: { x: box.x + (box.width - w) / 2, y: box.y + (box.height - h) / 2, width: w, height: h } });
    const url = await page.evaluate(async ([b64, cw, ch]) => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode(); const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, cw, ch); return c.toDataURL('image/webp', 0.82);
    }, [png.toString('base64'), W, H]);
    await writeFile(`public/parts/${id}-${theme}.webp`, Buffer.from(url.split(',')[1], 'base64'));
  }
  await page.close();
}
await Promise.all(['dark', 'light'].map((t) => draw(t, ids)));
await browser.close();
console.log(`${ids.length} parts drawn in two themes`);
