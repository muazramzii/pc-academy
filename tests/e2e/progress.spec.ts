import { paths } from '../../src/data/lessons/paths';
import { expect, prefs, test } from './helpers';

const v1 = { xp: 300, lessons: paths[0].topics.map((t) => t.lesson), missions: {}, challenges: { knowledge: 90 }, stages: ['cpu'], achievements: ['first-boot'], demo: { score: 88 }, boots: 1, repairs: 0, safetyViolations: 0, mistakes: 1, correctActions: 9 };

test('progress from version 1 is kept, and a finished path gives a certificate', async ({ page }) => {
  await prefs(page, { flat: true }); await page.addInitScript((s) => { if (!localStorage.getItem('pc-academy-progress')) localStorage.setItem('pc-academy-progress', JSON.stringify({ state: s, version: 1 })); }, v1);
  await page.goto('/progress'); await expect(page.getByTestId('xp')).toContainText('300 XP');
  await expect(page.locator('[data-certificate=beginner]')).toHaveAttribute('data-ready', 'true'); await expect(page.locator('[data-certificate=advanced]')).toHaveAttribute('data-ready', 'false');
  await page.getByRole('button', { name: /^Open certificate/ }).click(); const print = page.getByRole('button', { name: 'Print or save as PDF' }); await expect(print).toBeDisabled();
  await page.getByLabel('Name on the certificate').fill('Aisyah <b>Rahman</b>'); await expect(print).toBeEnabled();
  const sheet = page.getByTestId('certificate'); await expect(sheet).toContainText('Aisyah <b>Rahman</b>'); await expect(sheet).toContainText('not an accredited professional qualification'); await expect(sheet).toContainText(`${paths[0].topics.length} of ${paths[0].topics.length} modules`);
  await page.emulateMedia({ media: 'print' }); await expect(page.locator('.print-sheet')).toBeVisible(); await expect(page.locator('h1')).toBeHidden(); await expect(sheet).toBeHidden();
  await page.emulateMedia({ media: 'screen' }); await expect(page.locator('.print-sheet')).toBeHidden();
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain('Aisyah');
});

test('damaged progress is replaced by the last good copy, and the page says so', async ({ page }) => {
  await prefs(page, { flat: true }); await page.goto('/progress');
  await page.evaluate((s) => localStorage.setItem('pc-academy-progress', JSON.stringify({ state: s, version: 1 })), v1); await page.reload(); await expect(page.getByTestId('xp')).toContainText('300 XP');
  await page.evaluate(() => localStorage.setItem('pc-academy-progress', '{"state":{"xp":')); await page.reload();
  await expect(page.getByTestId('xp')).toContainText('300 XP'); await expect(page.locator('main [role=alert], [role=alert]').filter({ hasText: 'last good copy' })).toBeVisible();
});

test('volumes and scene settings are kept', async ({ page }) => {
  await prefs(page, { flat: true }); await page.goto('/settings');
  await page.getByRole('button', { name: 'Repair workshop' }).or(page.getByRole('radio', { name: 'Repair workshop' })).first().click();
  const range = page.getByRole('slider', { name: 'Camera speed' }); await range.focus(); await page.keyboard.press('End'); await expect(range).toHaveValue('2');
  await expect(page.getByRole('slider', { name: 'Tools and parts' })).toBeDisabled(); await page.reload();
  await expect(page.getByRole('slider', { name: 'Camera speed' })).toHaveValue('2'); expect(await page.evaluate(() => JSON.parse(localStorage.getItem('pc-academy-settings')!).state.place)).toBe('repair');
});
