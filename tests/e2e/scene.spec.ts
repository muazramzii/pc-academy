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

test('the CPU socket view leaves a fitted cooler out and other views bring it back', async ({ page }) => {
  test.slow(); await prefs(page, {});
  await page.goto('/workshop'); await page.locator('canvas[data-ready]').first().waitFor({ timeout: 90_000 });
  await page.getByRole('tab', { name: 'Build', exact: true }).click(); await page.getByTestId('load-ready').click();
  const view = async (name: RegExp) => { const tools = page.getByTestId('view-tools'); if (!await tools.isVisible()) await page.getByRole('button', { name: 'View tools' }).click(); await tools.getByRole('button', { name }).click(); };
  const note = page.getByText('Cooler hidden, paste not shown');
  await view(/^CPU socket/); await expect(note).toBeVisible({ timeout: 30_000 });
  await view(/^Corner/); await expect(note).toHaveCount(0, { timeout: 30_000 });
});

test('see-through shows the green board under a memory heat spreader', async ({ page }) => {
  test.slow(); await prefs(page, {});
  await page.goto('/explorer?part=ddr5-16-5600'); const canvas = page.locator('canvas[data-ready]').first(); await canvas.waitFor({ timeout: 90_000 });
  const green = async () => {
    const png = await canvas.screenshot();
    return page.evaluate(async (b64) => {
      const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const c = new OffscreenCanvas(320, 200).getContext('2d')!; c.drawImage(img, 0, 0, 320, 200); const d = c.getImageData(0, 0, 320, 200).data;
      let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > 60 && d[i + 1] > d[i] + 25 && d[i + 1] > d[i + 2] + 10) n++; return n / (320 * 200);
    }, png.toString('base64'));
  };
  expect(await green()).toBeLessThan(0.005);
  await page.getByRole('button', { name: 'See through' }).click();
  await expect.poll(green, { timeout: 60_000, intervals: [500, 1000, 2000] }).toBeGreaterThan(0.01);
});
