import type { Page } from '@playwright/test';
import { act, expect, powerButton, prefs, test } from './helpers';

const PAGES = ['/', '/academy', '/academy/first-boot', '/explorer', '/compatibility', '/budget', '/career', '/troubleshoot', '/progress', '/settings', '/workshop', '/build', '/airflow', '/performance', '/bios', '/os-install'];

/** Everything a screen reader needs: names, one main heading, labelled fields, no repeated ids and readable contrast. */
const audit = (page: Page) => page.evaluate(() => {
  const out: string[] = []; const seen = (e: Element) => !!(e as HTMLElement).offsetParent && getComputedStyle(e).visibility !== 'hidden';
  const text = (e: Element) => (e.getAttribute('aria-labelledby')?.split(' ').map((i) => document.getElementById(i)?.textContent).join(' ') || e.getAttribute('aria-label') || (e as HTMLInputElement).labels?.[0]?.textContent || e.textContent || e.querySelector('img')?.alt || e.getAttribute('title') || '').trim();
  document.querySelectorAll('button, a[href], input, select, textarea, [role=button], [role=tab], dialog[open]').forEach((e) => { if (seen(e) && !text(e)) out.push(`no name: ${e.outerHTML.slice(0, 120)}`); });
  document.querySelectorAll('img:not([alt]), canvas:not([aria-hidden=true]):not([aria-label])').forEach((e) => { if (!e.closest('[aria-label], [aria-hidden=true], [role=img]')) out.push(`no text alternative: ${e.outerHTML.slice(0, 120)}`); });
  if (document.querySelectorAll('h1').length !== 1) out.push(`${document.querySelectorAll('h1').length} main headings`);
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); ids.filter((i, n) => ids.indexOf(i) !== n).forEach((i) => out.push(`repeated id ${i}`));
  const rgb = (c: string) => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d')!; g.fillStyle = c; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data]; };
  const lum = (c: number[]) => { const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const under = (e: Element | null): number[] | null => { for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.backgroundImage !== 'none') return null; const c = rgb(s.backgroundColor); if (c[3] === 255) return c; if (c[3] > 0) return null; } return [255, 255, 255, 255]; };
  document.querySelectorAll('main *, header *, footer *').forEach((e) => {
    if (!seen(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) || e.closest('svg, canvas, :disabled, [aria-disabled=true], .sr-only, [data-testid=monitor]')) return;
    for (let n: Element | null = e; n; n = n.parentElement) if (getComputedStyle(n).opacity !== '1') return;
    const s = getComputedStyle(e); const bg = under(e); if (!bg) return; const a = lum(rgb(s.color)); const b = lum(bg); const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const px = parseFloat(s.fontSize); const need = px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5; if (ratio < need) out.push(`contrast ${ratio.toFixed(2)} for "${e.textContent!.trim().slice(0, 40)}"`);
  });
  return [...new Set(out)];
});

for (const [theme, lang] of [['dark', 'en'], ['light', 'ms']] as const) test(`names, headings and contrast in the ${theme} theme, ${lang}`, async ({ page }) => {
  test.slow(); await prefs(page, { flat: true, theme, lang }); const found: Record<string, string[]> = {};
  for (const path of PAGES) { await page.goto(path); await expect(page.locator('html')).toHaveAttribute('data-theme', theme); await expect(page.locator('h1').first()).toBeAttached(); await page.waitForTimeout(150); const list = await audit(page); if (list.length) found[path] = list; }
  expect(found).toEqual({});
});

test('a part can be installed and removed with the keyboard alone', async ({ page }) => {
  await prefs(page, { flat: true }); await page.goto('/workshop'); const press = async (name: RegExp) => { const b = page.getByRole('button', { name }).first(); await b.focus(); await expect(b).toBeFocused(); await page.keyboard.press('Enter'); };
  await press(/Frame Mid Tower/); await press(/Place on the workbench/); await expect(page.locator('[data-testid=flat-view] [data-slot=case]')).toContainText('Frame Mid Tower');
  await expect(powerButton(page)).toBeVisible(); await page.keyboard.press('Control+z'); await expect(page.locator('[data-testid=flat-view] [data-slot=case]')).not.toContainText('Frame Mid Tower');
});

test('the first Tab stop skips to the content', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari only moves to links with Tab when the user turns that on.');
  await prefs(page, { flat: true }); await page.goto('/academy'); await page.keyboard.press('Tab'); const first = page.locator(':focus'); await expect(first).toHaveAttribute('href', /^#/); await expect(first).toBeVisible(); void act;
});
