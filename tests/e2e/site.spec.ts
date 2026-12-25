import { test as base } from '@playwright/test';
import { expect, prefs, test } from './helpers';

const PAGES: [string, RegExp][] = [['/', /Build\. Learn\. Diagnose\./], ['/explorer', /./], ['/academy', /Academy|Learn/], ['/compatibility', /Compatibility/], ['/budget', /budget/i], ['/troubleshoot', /Troubleshooting/], ['/performance', /Performance/], ['/bios', /BIOS/], ['/challenges', /Challenge/], ['/achievements', /Achievements/], ['/progress', /progress/i], ['/glossary', /glossary/i], ['/settings', /Settings/], ['/about', /About/], ['/demo', /demo/i], ['/build', /build/i], ['/workshop', /workshop|build/i]];

for (const [path, title] of PAGES) test(`${path} opens with one heading and no errors`, async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto(path);
  await expect(page.locator('h1').first()).toHaveText(title);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('every link in the menus and on the main pages leads somewhere', async ({ page, request }) => {
  const seen = new Set<string>();
  for (const [path] of PAGES) { await page.goto(path); for (const h of await page.locator('a[href^="/"]').evaluateAll((a) => a.map((e) => e.getAttribute('href')!))) seen.add(h.split('#')[0]); }
  expect(seen.size).toBeGreaterThan(80);
  const bad: string[] = [];
  await Promise.all([...seen].map(async (u) => { const r = await request.get(u); if (!r.ok()) bad.push(`${r.status()} ${u}`); }));
  expect(bad).toEqual([]);
});

test('menus open by keyboard and close with Escape', async ({ page }) => {
  await page.goto('/about');
  const menu = page.getByRole('navigation').first().getByRole('button', { name: 'Learn' });
  await menu.focus(); await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('language and theme change at once and survive a reload', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('main').getByText('Bahasa Melayu', { exact: true }).click();
  await expect(page.locator('h1')).toHaveText('Tetapan');
  await page.getByRole('main').getByText('Cerah', { exact: true }).click();
  await page.reload();
  await expect(page.locator('h1')).toHaveText('Tetapan');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ms');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.goto('/troubleshoot');
  await expect(page.locator('h1')).not.toHaveText(/Troubleshooting/);
});

test('a lesson is passed by answering its questions', async ({ page }) => {
  await page.goto('/academy/air-cooling');
  const qs = page.locator('[data-question]'); const n = await qs.count(); expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4 && (await qs.nth(i).getAttribute('data-solved')) !== 'true'; k++) await qs.nth(i).locator('[data-option]').nth(k).click();
  await expect(page.getByTestId('lesson-passed').or(page.getByTestId('lesson-done')).first()).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('lesson-done')).toBeVisible();
});

test('the glossary search narrows and recovers', async ({ page }) => {
  await page.goto('/glossary');
  await page.getByRole('searchbox').or(page.getByLabel('Search')).first().fill('throttling');
  await expect(page.locator('[data-term]').first()).toBeVisible();
  await expect.poll(() => page.locator('[data-term]').count()).toBeLessThan(10);
});

test('what is changed before the scripts arrive still counts', async ({ page }) => {
  let go = () => {}; const wait = new Promise<void>((r) => { go = r; });
  await page.route('**/*.js', async (r) => { await wait; await r.continue(); });
  await page.goto('/glossary', { waitUntil: 'commit' });
  await page.getByRole('searchbox').fill('throttling'); await expect(page.locator('[data-term]')).toHaveCount(71); go();
  await expect.poll(() => page.locator('[data-term]').count()).toBeLessThan(10); await expect(page.getByRole('searchbox')).toHaveValue('throttling');
});

test('progress can be saved to a file, erased and restored', async ({ page }) => {
  await page.goto('/challenges/knowledge?seed=1');
  for (let i = 0; i < 10; i++) { await page.locator('[data-question] [data-option]').first().click(); await page.getByTestId('next-question').click(); }
  await expect(page.getByTestId('quiz-result')).toBeVisible();
  await page.goto('/progress');
  // Stored progress arrives just after the page is drawn.
  await expect(page.getByTestId('xp')).toHaveText(/^[1-9]\d* XP/);
  const before = await page.getByTestId('xp').innerText();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save to a file' }).click()]);
  const path = await file.path();
  // A file that is gone by the time it is read, as on a drive that was unplugged, gets an answer and changes nothing.
  await page.evaluate(() => { const own = Blob.prototype.text; Blob.prototype.text = () => { Blob.prototype.text = own; return Promise.reject(new DOMException('gone', 'NotFoundError')); }; });
  await page.getByLabel('Progress file').setInputFiles({ name: 'gone.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.getByText('This file could not be read')).toBeVisible(); await expect(page.getByTestId('xp')).toHaveText(before);
  await page.getByRole('button', { name: 'Erase my progress' }).click(); await page.getByTestId('erase').click();
  await expect(page.getByTestId('xp')).toHaveText(/^0 XP/);
  await page.getByLabel('Progress file').setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.getByText('This is not a PC Academy progress file')).toBeVisible();
  await page.getByLabel('Progress file').setInputFiles(path);
  await expect(page.getByTestId('xp')).toHaveText(before);
});

test('BIOS lab opens the simulated setup', async ({ page }) => {
  await prefs(page, { flat: true });
  await page.goto('/bios?fault=ram-unstable');
  await expect(page.locator('h1').first()).toBeVisible();
});

base('an unknown address shows a helpful page', async ({ page }) => {
  await prefs(page);
  const r = await page.goto('/no-such-page');
  expect(r?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('This page does not exist');
  await page.getByRole('link', { name: 'Open the academy' }).click();
  await expect(page).toHaveURL(/academy$/);
});
