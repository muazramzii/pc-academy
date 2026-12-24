import type { Page } from '@playwright/test';
import { act, cable, expect, prefs, slot, test } from './helpers';

const put = async (page: Page, category: string, part: string, into: string, turns = 0) => {
  const item = page.locator(`[data-part="${part}"]`);
  if (!(await item.isVisible())) await page.locator('aside').first().getByRole('button', { name: new RegExp(`^${category}`) }).click();
  await item.click();
  for (let i = 0; i < turns; i++) await page.keyboard.press('r');
  await slot(page, into).click();
};
const power = (page: Page) => page.getByRole('toolbar').locator('[data-tool=power]');

test('free build: build a small computer by hand, start it, break it, repair it', async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/workshop');
  await expect(page.getByTestId('flat-view')).toBeVisible();

  await put(page, 'Case', 'frame-mid', 'case');
  await act(page, 'standoffs').click(); await act(page, 'io').click(); await act(page, 'covers').click(); await act(page, 'panel').click();
  await page.locator('aside').first().getByRole('button', { name: /^Motherboard/ }).click();
  await page.locator('[data-part=aurora-b650]').click();
  await page.getByRole('button', { name: 'Install in the case' }).click();
  await act(page, 'secure').click();

  await slot(page, 'cpu').click(); await act(page, 'socket').click();
  await put(page, 'CPU', 'kestrel-5-760', 'cpu', 3);
  await act(page, 'secure').click(); await act(page, 'paste-good').click();
  await slot(page, 'cooler').click(); await act(page, 'film').click();
  await put(page, 'Cooling', 'breeze-tower-120', 'cooler');
  await act(page, 'secure').click();
  for (const s of ['dimm2', 'dimm4']) { await put(page, 'Memory', 'ddr5-16-5600', s, 2); await act(page, 'secure').click(); }
  await put(page, 'Power supply', 'volt-650', 'psu'); await act(page, 'secure').click();
  await put(page, 'Peripherals', 'monitor-27', 'monitor');
  for (const c of ['atx24', 'cpuFan', 'monitorPower', 'ac']) { await cable(page, c).click(); await act(page, 'connect').click(); }
  await cable(page, 'display').click(); await act(page, 'to-board').click();
  await cable(page, 'fpPower').click(); await page.locator('[data-pins="6-8"]').click();
  await slot(page, 'psu').click(); await act(page, 'switch').click();

  // CPU power is still missing.
  await power(page).click();
  await expect(page.locator('[data-outcome=post-fail]').first()).toBeVisible({ timeout: 25_000 });
  await expect(page.getByTestId('caption')).toContainText('Debug light: CPU');
  await cable(page, 'eps1').click(); await act(page, 'eps').click();
  await expect(page.getByTestId('message')).toContainText(/off/i);
  await act(page, 'power-off').click();
  await act(page, 'eps').click();
  await slot(page, 'psu').click(); await act(page, 'switch').click();
  await power(page).click();
  // There is no drive yet, so it stops after a good self-test.
  await expect(page.locator('[data-outcome=no-boot-device]').first()).toBeVisible({ timeout: 25_000 });
  await power(page).click();
  await slot(page, 'psu').click(); await act(page, 'switch').click();
  await put(page, 'Storage', 'nvme-1tb', 'm2_1'); await act(page, 'secure').click(); await act(page, 'os').click();
  await slot(page, 'psu').click(); await act(page, 'switch').click();
  await power(page).click();
  await expect(page.locator('[data-outcome=os]').first()).toBeVisible({ timeout: 25_000 });

  // The build survives a reload.
  await page.getByRole('button', { name: 'Save' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Load' }).click();
  await expect(slot(page, 'cpu')).toContainText('Kestrel 5 760');
  await expect(slot(page, 'm2_1')).toContainText('Secured');
});

test('guided build: a stage explains, checks and completes', async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/build');
  await expect(page.locator('[data-stage]')).toBeVisible();
  const stage = await page.locator('[data-stage]').getAttribute('data-stage');
  for (let i = 0; i < 14; i++) {
    const li = page.locator('[data-testid=tasks] li[aria-current=step]'); if (!(await li.count())) break;
    const id = await li.getAttribute('data-task'); const wrong = li.locator('[data-option=wrong]');
    if (i === 0 && await wrong.count()) { await wrong.first().click(); await expect(li.locator('[aria-live=polite]')).not.toBeEmpty(); }
    const rights = li.locator('[data-option=right]');
    if (await rights.count()) { const n = await rights.count(); for (let k = 0; k < n; k++) await rights.nth(k).click().catch(() => {}); }
    else if (await li.locator('[data-act=assist]').count()) await li.locator('[data-act=assist]').click();
    else await li.locator('.btn-primary').first().click();
    await expect(page.locator(`[data-task="${id}"][data-done=true]`)).toBeVisible();
  }
  await expect(page.getByTestId('stage-done')).toBeVisible();
  await page.goto('/progress');
  await expect(page.getByRole('progressbar', { name: 'Guided build stages' })).toHaveAttribute('aria-valuenow', '1');
  expect(stage).toBeTruthy();
});
