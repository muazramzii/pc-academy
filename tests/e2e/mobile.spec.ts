import { expect, prefs, test } from './helpers';

test('the panel below the view folds, and makes room while a part is in hand', async ({ page }) => {
  test.slow(); await prefs(page); await page.goto('/workshop'); await page.locator('canvas[data-ready]').waitFor();
  const sheet = page.getByTestId('sheet'); const canvas = page.locator('canvas[data-ready]'); await expect(sheet).toHaveAttribute('data-size', 'half'); const half = (await canvas.boundingBox())!.height;
  await page.getByRole('button', { name: 'Make this panel smaller' }).tap(); await expect(sheet).toHaveAttribute('data-size', 'low'); await expect.poll(async () => (await canvas.boundingBox())!.height).toBeGreaterThan(half + 100);
  await sheet.getByRole('button', { name: 'Parts', exact: true }).tap(); await expect(sheet).toHaveAttribute('data-size', 'half');
  await page.getByRole('button', { name: /Frame Mid Tower/ }).tap(); await expect(page.getByTestId('held')).toBeVisible(); await expect(sheet).toHaveAttribute('data-size', 'low');
  await page.getByRole('button', { name: 'Place on the workbench' }).tap(); await expect(sheet).toHaveAttribute('data-size', 'half'); await expect(page.getByTestId('held')).toHaveCount(0);
});

test('in landscape the panel sits beside the view and nothing overflows', async ({ page }) => {
  test.slow(); await page.setViewportSize({ width: 844, height: 390 }); await prefs(page); await page.goto('/build'); await page.locator('canvas[data-ready]').waitFor();
  const view = (await page.locator('canvas[data-ready]').boundingBox())!; const sheet = (await page.getByTestId('sheet').boundingBox())!;
  expect(sheet.x).toBeGreaterThanOrEqual(view.x + view.width - 1); expect(view.width).toBeGreaterThan(300); expect(view.height).toBeGreaterThan(180);
  expect(await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight])).toEqual([0, 0]);
});

test('buttons are large enough for a finger', async ({ page }) => {
  await prefs(page, { flat: true }); const small: string[] = [];
  for (const path of ['/', '/workshop', '/build', '/troubleshoot', '/settings']) { await page.goto(path); await expect(page.locator('h1').first()).toBeAttached(); small.push(...await page.evaluate((p) => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && !b.closest('.sr-only')).map((b) => ({ b, r: b.getBoundingClientRect() })).filter(({ r }) => r.width > 0 && (r.height < 24 || r.width < 24)).map(({ b, r }) => `${p}: ${b.textContent!.slice(0, 30)} ${Math.round(r.width)}×${Math.round(r.height)}`), path)); }
  expect(small).toEqual([]);
});

test('the power button is in view without scrolling the tools', async ({ page }) => {
  await prefs(page, { flat: true });
  for (const path of ['/workshop', '/build', '/bios', '/troubleshoot/silent-computer']) { await page.goto(path); await expect(page.locator('[data-tool=power]').first(), path).toBeInViewport({ ratio: 1 }); }
});
