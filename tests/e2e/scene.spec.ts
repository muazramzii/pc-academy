import type { Page } from '@playwright/test';
import { expect, prefs, test } from './helpers';

/** Share of pixels that differ from the most common colour. An empty canvas gives almost nothing. */
async function drawn(page: Page) {
  const png = await page.locator('canvas').first().screenshot();
  return page.evaluate(async (b64) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = new OffscreenCanvas(160, 100).getContext('2d')!; c.drawImage(img, 0, 0, 160, 100);
    const d = c.getImageData(0, 0, 160, 100).data; const n = new Map<number, number>();
    for (let i = 0; i < d.length; i += 4) { const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4); n.set(k, (n.get(k) ?? 0) + 1); }
    return 1 - Math.max(...n.values()) / (160 * 100);
  }, png.toString('base64'));
}

for (const path of ['/', '/workshop', '/explorer?part=vantage-g7', '/demo']) test(`3D scene is drawn on ${path}`, async ({ page }) => {
  test.slow(); // Machines without a graphics card draw these scenes in software. The check is what is drawn, not how fast.
  await prefs(page);
  await page.goto(path);
  await expect(page.locator('canvas[data-ready]').first()).toBeVisible({ timeout: 90_000 });
  await expect.poll(() => drawn(page), { timeout: 90_000, intervals: [1000, 2000, 3000] }).toBeGreaterThan(0.12);
});

test('without WebGL the workshop falls back to the 2D view', async ({ page }) => {
  await prefs(page);
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, ...a: unknown[]) { return /webgl/.test(k) ? null : (get as (...q: unknown[]) => unknown).call(this, k, ...a); } as typeof get; });
  await page.goto('/workshop');
  await expect(page.getByTestId('flat-view')).toBeVisible({ timeout: 20_000 });
});

test('automatic quality starts at Low when the browser reports no graphics card', async ({ page }) => {
  // The browser answers this question by refusing a context, so the test refuses it too.
  await page.addInitScript(() => {
    const old = HTMLCanvasElement.prototype.getContext as (...a: unknown[]) => unknown;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, o?: WebGLContextAttributes) { return o?.failIfMajorPerformanceCaveat ? null : old.call(this, kind, o); } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto('/workshop');
  await expect(page.locator('canvas[data-ready=true]')).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('[data-quality]')).toHaveAttribute('data-quality', 'low');
});
