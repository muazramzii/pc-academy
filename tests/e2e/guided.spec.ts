import type { Locator, Page } from '@playwright/test';
import { act, expect, prefs, test } from './helpers';

/** Completes the open task the way a learner can: answers, tools, or the button that does the step. */
async function finish(page: Page, li: Locator) {
  const rights = li.locator('[data-option=right]');
  if (await rights.count()) { const n = await rights.count(); for (let k = 0; k < n; k++) await rights.nth(k).click().catch(() => {}); return; }
  const inspect = li.getByTestId('inspect-tool');
  if (await inspect.count()) {
    for (const row of await inspect.locator('[data-area]').all()) await row.getByText('Looks right').click();
    await act(page, 'compare-check').click(); await act(page, 'inspect-done').click(); return;
  }
  const screws = li.getByTestId('screws');
  if (await screws.count()) {
    // The first two by hand, then the shortcut for the rest.
    if (await li.locator('[data-screw="0"][data-tight=false]').count()) await li.locator('[data-screw="0"]').click();
    const all = li.locator('[data-act=secure]'); if (await all.count()) await all.click(); return;
  }
  for (const k of ['do', 'assist']) { const b = li.locator(`[data-act=${k}]`); if (await b.count()) { await b.click(); return; } }
  const down = li.getByRole('button', { name: 'Shut down' }); if (await down.count()) await down.click();
  await li.locator('.btn-primary').first().click();
}

const STAGES = ['prep', 'cpu', 'paste', 'cooler', 'ram', 'm2', 'case', 'board', 'psu', 'power', 'gpu', 'sata', 'fans', 'front', 'cables', 'external', 'inspect'];

/** Each stage runs alone. Earlier stages are prepared with the button that learners also have. */
for (const [n, stage] of STAGES.entries()) test(`guided build, stage ${n + 1} (${stage}): every task can be completed`, async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/build');
  await page.locator(`[data-stage-link="${stage}"]`).click();
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-stage', stage);
  if (await page.getByTestId('prepare').count()) await page.getByTestId('prepare').click();
  await expect(page.getByTestId('tasks')).toBeVisible();
  for (let i = 0; i < 20; i++) {
    const li = page.locator('[data-testid=tasks] li[aria-current=step]'); if (!(await li.count())) break;
    const id = await li.getAttribute('data-task');
    const wrong = li.locator('[data-option=wrong]'); if (i === 0 && await wrong.count()) { await wrong.first().click(); await expect(li.locator('[aria-live=polite]')).not.toBeEmpty(); }
    await finish(page, li);
    await expect(page.locator(`[data-task="${id}"][data-done=true]`), `${stage}/${id}`).toBeVisible({ timeout: 25_000 });
  }
  await expect(page.getByTestId('stage-done')).toBeVisible();
  if (n % 6 === 0) { await page.goto('/progress'); await expect(page.getByRole('progressbar', { name: 'Guided build stages' })).toHaveAttribute('aria-valuenow', '1'); }
});
