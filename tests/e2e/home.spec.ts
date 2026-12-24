import { expect, prefs, test } from './helpers';

test('the homepage takes the computer apart and puts it back', async ({ page }) => {
  test.slow(); await prefs(page); await page.goto('/');
  const stage = page.getByTestId('teardown'); await stage.scrollIntoViewIfNeeded(); await expect(stage).toHaveAttribute('data-stop', '0');
  const steps = stage.getByRole('button'); const count = await steps.count(); expect(count).toBe(8);
  for (const i of [2, 5, 7]) { await steps.nth(i).click(); await expect(stage).toHaveAttribute('data-stop', String(i)); await expect(steps.nth(i)).toHaveAttribute('aria-current', 'step'); }
});

test('the memory preview refuses a turned module and accepts it once it is turned around', async ({ page }) => {
  test.slow(); await prefs(page); await page.goto('/');
  const box = page.getByTestId('module'); await box.scrollIntoViewIfNeeded(); await expect(box).toHaveAttribute('data-seated', 'false');
  await box.getByRole('button', { name: 'Press it in' }).click(); await expect(box).toHaveAttribute('data-seated', 'false'); await expect(page.locator('[data-phase=build]')).toContainText(/notch/i);
  await box.getByRole('button', { name: 'Turn it around' }).click(); await box.getByRole('button', { name: 'Press it in' }).click(); await expect(box).toHaveAttribute('data-seated', 'true');
});

test('turning a fan around changes the airflow result on the homepage', async ({ page }) => {
  test.slow(); await prefs(page); await page.goto('/');
  const box = page.getByTestId('home-air'); await box.scrollIntoViewIfNeeded(); const before = await box.getAttribute('data-path'); const text = await box.innerText();
  await page.locator('[data-phase=air]').getByRole('button', { name: /fan/i }).first().click(); await expect.poll(async () => (await box.getAttribute('data-path')) !== before || (await box.innerText()) !== text).toBe(true);
});

test('without 3D the homepage lists the same steps as text', async ({ page }) => {
  await prefs(page, { flat: true }); await page.goto('/');
  await expect(page.locator('canvas')).toHaveCount(0); await expect(page.locator('[data-phase=explore] li')).toHaveCount(6);
  await expect(page.getByRole('link', { name: 'Start building' }).first()).toBeVisible();
});
