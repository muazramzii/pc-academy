import { expect, test } from '@playwright/test';
import { prefs } from './helpers';

test('airflow lab: fans, presets and before and after', async ({ page }) => {
  // Low graphics: this is about the lab, and a machine without a graphics card needs a minute for the first pictures at High.
  test.slow(); await prefs(page, {});
  await page.goto('/airflow');
  const monitor = page.getByTestId('air-monitor');
  await expect(monitor).toHaveAttribute('data-on', 'true', { timeout: 90_000 });
  await expect(monitor).toHaveAttribute('data-path', 'through');
  await page.getByTestId('air-keep').click();
  await expect(page.getByTestId('air-verdict')).toContainText('the same');

  await page.locator('[data-fan=fanRear]').click();
  await page.getByText('Blows in', { exact: true }).click();
  await expect(page.locator('[data-fan=fanRear]')).toHaveAttribute('data-dir', 'intake');
  await expect(page.getByTestId('air-verdict')).toContainText('hotter');

  await page.getByRole('tab', { name: 'Monitor' }).click();
  await page.locator('[data-preset=none]').click();
  await expect(monitor).toHaveAttribute('data-path', 'still');
  await page.locator('[data-preset=front-back]').click();
  await expect(monitor).toHaveAttribute('data-path', 'through');
});

test('airflow lab: fans can be changed with the keyboard', async ({ page }) => {
  await prefs(page, {});
  await page.goto('/airflow');
  const top = page.locator('[data-fan=fanTop]');
  await top.focus(); await page.keyboard.press('Enter');
  await expect(top).toHaveAttribute('aria-pressed', 'true');
  await page.getByText('Fan connected', { exact: true }).click();
  await expect(top).toHaveAttribute('data-on', 'true');
});

test('a running computer does not repaint the studio light', async ({ page }) => {
  // A fixed quality, because the automatic one repaints the light map for a good reason when it changes level.
  test.slow(); await prefs(page, {});
  // The light map is the only cube in the scene, and it gets new mipmaps when it is painted. That costs more than the whole scene.
  await page.addInitScript(() => {
    const w = window as unknown as { mips: number }; w.mips = 0;
    const old = WebGL2RenderingContext.prototype.generateMipmap; WebGL2RenderingContext.prototype.generateMipmap = function (target) { if (target === WebGL2RenderingContext.TEXTURE_CUBE_MAP) w.mips++; old.call(this, target); };
  });
  await page.goto('/airflow');
  await expect(page.getByTestId('air-monitor')).toHaveAttribute('data-on', 'true', { timeout: 90_000 });
  await page.waitForTimeout(2000);
  const count = () => page.evaluate(() => (window as unknown as { mips: number }).mips);
  const before = await count(); await page.waitForTimeout(2500);
  expect(before).toBeGreaterThan(0); expect(await count()).toBe(before);
});
