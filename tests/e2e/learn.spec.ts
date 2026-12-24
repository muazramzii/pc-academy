import { expect, prefs, test } from './helpers';

test('the budget builder suggests, upgrades and opens a computer', async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/budget');
  const box = page.getByTestId('budget');
  await expect(page.getByTestId('price-note')).toContainText('not real shop prices');
  await page.locator('[data-purpose="office"]').click();
  await expect(page.getByTestId('budget-value')).toHaveText('RM 2,300');
  expect(Number(await box.getAttribute('data-left'))).toBeGreaterThanOrEqual(0);
  const before = Number(await box.getAttribute('data-total'));
  await page.locator('[data-upgrade]').first().click();
  expect(Number(await box.getAttribute('data-total'))).toBeGreaterThan(before);
  // A clash shows up at once and blocks the workshop.
  await page.locator('[data-pick="cpu"]').selectOption('meridian-i5-136k');
  await expect(box).toHaveAttribute('data-status', 'incompatible');
  await expect(page.getByTestId('open-build')).toBeDisabled();
  await page.getByTestId('suggest').click();
  await expect(box).not.toHaveAttribute('data-status', 'incompatible');
  await page.getByTestId('open-build').click();
  await expect(page).toHaveURL(/workshop/);
});

test('an unknown measurement is shown as unverified', async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/compatibility?example=6');
  await expect(page.getByTestId('compat')).toHaveAttribute('data-worst', 'unverified');
  await expect(page.locator('[data-rule="gpu-thickness"]')).toHaveAttribute('data-status', 'unverified');
});

test('the explorer explains a point, links to repair cases and keeps the address', async ({ page }) => {
  await prefs(page);
  await page.goto('/explorer?part=aurora-b650');
  await page.locator('[data-spot-list="vrm"]').click();
  await expect(page.getByText('Power stages under this heatsink')).toBeVisible();
  await expect(page.getByTestId('related').getByRole('link').first()).toBeVisible();
  await page.locator('[data-kind="ram"]').click();
  await expect(page).toHaveURL(/part=ddr5-16-5600/);
  await page.getByTestId('without').click();
  await expect(page).toHaveURL(/bios\?fault=no-ram/);
});

test('a path moves forward when a lesson is finished', async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/academy');
  const path = page.locator('[data-path="beginner"]');
  await expect(path).toHaveAttribute('data-done', '0');
  await page.goto('/academy/hardware-safety');
  await expect(page.getByTestId('objective')).toBeVisible();
  for (const [q, o] of [[0, 1], [1, 0]]) await page.locator(`[data-question="${q}"] [data-option="${o}"]`).click();
  await expect(page.getByTestId('lesson-passed')).toContainText('1 of 6 topics');
  await page.goto('/academy');
  await expect(path).toHaveAttribute('data-done', '1');
});

test('the performance lab names a different limit for different work', async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/performance');
  await expect(page.getByTestId('monitor')).toHaveAttribute('data-on', 'true', { timeout: 30_000 });
  await page.locator('[data-workload="ai"]').click();
  await expect(page.getByTestId('limit')).toHaveAttribute('data-limit', 'vram');
  await page.locator('[data-workload="code"]').click();
  await expect(page.getByTestId('limit')).toHaveAttribute('data-limit', 'cpu');
});
