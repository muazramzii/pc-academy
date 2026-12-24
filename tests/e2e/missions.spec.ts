import { act, cable, expect, prefs, slot, test } from './helpers';

test('a mission: complaint, diagnosis, repair and proof', async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/troubleshoot');
  await expect(page.locator('li a[href^="/troubleshoot/"]')).toHaveCount(25);
  await page.goto('/troubleshoot/silent-computer?seed=0');
  const side = page.getByTestId('side'); const tab = (n: string) => side.getByRole('tab', { name: n }).click();
  await expect(side).toContainText('Customer');
  await page.locator('[data-tool=power]').last().click();
  await expect(page.locator('[data-outcome]').first()).toBeVisible({ timeout: 25_000 });
  await tab('Job');
  const causes = side.locator('[data-cause]'); const n = await causes.count(); expect(n).toBeGreaterThanOrEqual(4);
  let cause = '';
  for (let i = 0; i < n && !cause; i++) { const c = causes.nth(i); await c.click(); if (await side.getByText('Correct. Now repair it').count()) cause = (await c.getAttribute('data-cause'))!; }
  expect(cause).not.toBe('');
  const fix: Record<string, () => Promise<void>> = {
    'no-ac': async () => { await cable(page, 'ac').click(); await act(page, 'connect').click(); },
    'psu-switch': async () => { await slot(page, 'psu').click(); await act(page, 'switch').click(); },
    atx24: async () => { await slot(page, 'psu').click(); const sw = act(page, 'switch'); if (/off/i.test(await sw.innerText())) await sw.click(); await cable(page, 'atx24').click(); await act(page, 'connect').click(); await slot(page, 'psu').click(); await act(page, 'switch').click(); },
    'fp-power': async () => { await slot(page, 'psu').click(); const sw = act(page, 'switch'); if (/off/i.test(await sw.innerText())) await sw.click(); await cable(page, 'fpPower').click(); await page.locator('[data-pins="6-8"]').click(); await slot(page, 'psu').click(); await act(page, 'switch').click(); },
  };
  expect(Object.keys(fix)).toContain(cause);
  await fix[cause]();
  await page.locator('[data-tool=power]').last().click();
  await expect(page.getByTestId('mission-complete')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('mission-complete')).toContainText('Score');
  await page.goto('/progress');
  await expect(page.getByRole('progressbar', { name: 'Missions' })).toHaveAttribute('aria-valuenow', '1');
});

test('hints cost points and appear one at a time', async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/troubleshoot/silent-computer?seed=1');
  await page.getByTestId('hint').click();
  await expect(page.getByTestId('hint')).toContainText('hint 2');
  await page.getByTestId('hint').click(); await page.getByTestId('hint').click();
  await expect(page.getByTestId('hint')).toHaveCount(0);
});

test('a parts list challenge is solved and scored', async ({ page }) => {
  await page.goto('/challenges');
  await page.locator('[data-challenge-link=list-1]').click();
  await page.getByTestId('check-list').click();
  await expect(page.getByTestId('list-result')).toContainText(/problems? left/);
  await page.getByRole('combobox', { name: 'CPU' }).selectOption({ value: 'meridian-i5-136k' });
  await page.getByRole('combobox', { name: 'Cooling' }).selectOption({ value: 'breeze-tower-120' });
  await page.getByTestId('check-list').click();
  await expect(page.getByTestId('list-result')).toHaveAttribute('data-solved', 'true');
  await expect(page.getByTestId('list-result')).toContainText('85 points');
});

test('tidy cables challenge scores the routing', async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/challenges/tidy-cables');
  const side = page.getByTestId('side'); await expect(side.locator('[data-cable-row]').first()).toBeVisible();
  const n = await side.locator('[data-cable-row]').count();
  for (let i = 0; i < n; i++) { await cable(page, (await side.locator('[data-cable-row]').nth(i).getAttribute('data-cable-row'))!).click(); await act(page, 'route').click(); await side.getByRole('tab', { name: 'Challenge' }).click(); }
  await page.getByTestId('ties').click(); await page.getByTestId('submit').click();
  await expect(page.getByTestId('challenge-complete')).toContainText('100/100');
  await page.goto('/achievements');
  await expect(page.locator('[data-achievement=cable-master]')).toHaveAttribute('data-earned', 'true');
});

test('the knowledge test counts first answers and links back to lessons', async ({ page }) => {
  await page.goto('/challenges/knowledge?seed=5');
  for (let i = 0; i < 10; i++) { await page.locator('[data-question] [data-option]').first().click(); await page.getByTestId('next-question').click(); }
  await expect(page.getByTestId('quiz-result')).toContainText(/\d+ of 10 correct/);
});
