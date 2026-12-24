import type { Page } from '@playwright/test';
import { act, cable, expect, prefs, test } from './helpers';

const current = (page: Page) => page.locator('[data-testid=tasks] li[aria-current=step]');

/** Takes the part in hand, turns it upright and puts it in the suggested place. */
async function placeHeld(page: Page) {
  const bar = page.getByTestId('held');
  for (let i = 0; i < 4 && !(await bar.getByText('not turned').isVisible()); i++) await bar.getByRole('button', { name: /^Rotate/ }).click();
  await bar.locator('.btn-primary').click();
}

/** Does every task of a scene by hand, the way the panel suggests. */
async function playScene(page: Page) {
  for (let i = 0; i < 20; i++) {
    const li = current(page); if (!(await li.count())) return;
    const id = await li.getAttribute('data-task');
    const take = li.locator('[data-take]'); const right = li.locator('[data-option=right]'); const power = li.locator('[data-tool=power]');
    if (await take.count()) { await take.click(); await placeHeld(page); }
    else if (await right.count()) await right.first().click();
    else if (await power.count()) await power.click();
    else await li.locator('.btn-primary').first().click();
    await expect(page.locator(`[data-task="${id}"][data-done=true]`).or(page.locator(`[data-task="${id}"] [data-take], [data-task="${id}"] .btn-primary`)).first()).toBeVisible({ timeout: 25_000 });
  }
}

test('the demo runs from an empty case, through the missing cable, to a working computer', async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/demo');
  const scene = (id: string) => expect(page.locator(`[data-scene=${id}]`)).toBeVisible();
  await scene('welcome');
  await page.getByTestId('next').click();
  for (const id of ['board', 'cpu', 'ram', 'gpu', 'power']) {
    await scene(id);
    await expect(page.getByTestId('next')).toBeDisabled();
    await playScene(page);
    await page.getByTestId('next').click();
  }

  await scene('failure');
  await current(page).locator('.btn-primary').click();
  await current(page).locator('[data-tool=power]').click();
  await expect(page.locator('[data-task=read][aria-current=step]')).toBeVisible({ timeout: 25_000 });
  await expect(page.locator('[data-scene=failure]')).not.toContainText('EPS');
  await current(page).locator('[data-option=wrong]').first().click();
  await current(page).locator('[data-option=right]').click();
  await expect(page.getByTestId('next')).toBeDisabled();
  await cable(page, 'eps1').click();
  await page.getByRole('tab', { name: 'Demo' }).click();
  await page.getByTestId('next').click();

  await scene('repair');
  await act(page, 'isolate').click();
  await playScene(page);
  await page.getByTestId('next').click();
  await scene('boot');
  await playScene(page);
  await page.getByTestId('next').click({ timeout: 30_000 });

  const end = page.getByTestId('demo-complete');
  await expect(end).toContainText('Completion score');
  await expect(end).toContainText('Components installed');
  await end.getByRole('link', { name: 'Continue to full simulator' }).click();
  await expect(page).toHaveURL(/\/workshop$/);
  await page.goto('/progress');
  await expect(page.getByRole('link', { name: /Interactive demo/ }).last()).toBeVisible();
});

test('the CPU cannot go in while it is turned the wrong way', async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/demo');
  await page.getByTestId('next').click(); await playScene(page); await page.getByTestId('next').click();
  await current(page).locator('.btn-primary').first().click();
  await page.locator('[data-take=kestrel-5-760]').click();
  await page.getByTestId('held').locator('.btn-primary').click();
  await expect(page.getByTestId('message')).toContainText(/turn|align|triangle|line/i);
  await expect(page.getByTestId('held')).toBeVisible();
  await placeHeld(page);
  await expect(page.locator('[data-task=cpu][data-done=true]')).toBeVisible();
});
