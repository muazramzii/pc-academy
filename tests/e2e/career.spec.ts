import { act, expect, prefs, slot, test } from './helpers';

test('repair shop: evidence, diagnosis, repair, proof and report', async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/career');
  await expect(page.getByTestId('rank')).toHaveAttribute('data-rank', '0');
  await expect(page.locator('[data-job-link]')).toHaveCount(5);
  await page.getByRole('button', { name: 'Open every level now' }).first().click();
  await expect(page.locator('[data-job-link]')).toHaveCount(17);

  await page.goto('/career/long-holiday?seed=0');
  const side = page.getByTestId('side'); const tab = (n: string) => side.getByRole('tab', { name: n }).click();
  await expect(side.locator('[data-cause]').first()).toBeDisabled();
  await tab('Tools');
  await page.locator('[data-tool-id=power]').click();
  await expect(page.getByTestId('reading')).toContainText('240 V');
  await page.getByLabel('Part', { exact: true }).selectOption('s:psu');
  await expect(page.getByTestId('inspected')).not.toBeEmpty();
  await page.locator('[data-tool=power]').last().click();
  await expect(page.locator('[data-outcome]').first()).toBeVisible({ timeout: 25_000 });
  await tab('Job');
  await side.locator('[data-cause=psu-switch]').click();
  await expect(side.getByText('Correct. Now repair it')).toBeVisible();
  await slot(page, 'psu').click(); await act(page, 'switch').click();
  await page.locator('[data-tool=power]').last().click();
  await tab('Job');
  await expect(page.getByTestId('job-report')).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-advice=psu-switch]').click();
  await expect(page.getByTestId('mission-complete')).toContainText('98/100');
  await expect(page.getByTestId('score-card')).toContainText('30 of 30');
  await page.goto('/career');
  await expect(page.locator('[data-job-link=long-holiday]')).toContainText('Best 98');
});
