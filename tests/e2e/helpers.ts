import { expect, test as base, type Page } from '@playwright/test';

/**
 * Cloudflare adds its Web Analytics script to every page of the live domain. The content security policy refuses it, so no
 * visitor data is sent, and the browser reports the refusal. Only that one message is expected, and only on the live site.
 */
const expected = (text: string) => !!process.env.PW_BASE_URL?.startsWith('https://') && text.startsWith("Loading the script 'https://static.cloudflareinsights.com/") && text.includes('has been blocked');

/**
 * Every test fails when the page throws or logs an error. Opening a page also waits until the scripts have taken it over, which
 * marks the document with its contrast. A key pressed before that reaches a button that cannot answer yet.
 */
export const test = base.extend<{ problems: string[] }>({
  page: async ({ page }, run) => {
    const goto = page.goto.bind(page); const reload = page.reload.bind(page); const ready = () => page.locator('html[data-contrast]').waitFor({ state: 'attached', timeout: 30_000 });
    page.goto = async (url, o) => { const r = await goto(url, o); if (o?.waitUntil !== 'commit') await ready(); return r; };
    page.reload = async (o) => { const r = await reload(o); await ready(); return r; };
    await run(page);
  },
  problems: [async ({ page }, use) => {
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !expected(m.text())) problems.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
    await use(problems);
    expect(problems).toEqual([]);
  }, { auto: true }],
});
export { expect };

interface Prefs { lang?: 'en' | 'ms'; flat?: boolean; theme?: 'dark' | 'light'; quality?: 'low' | 'high' }
/** Stores settings before the page loads. The 2D view keeps long flows fast; 3D has its own tests. */
export async function prefs(page: Page, p: Prefs = {}) {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('pc-academy-settings')) localStorage.setItem('pc-academy-settings', JSON.stringify({ state: { quality: 'low', motion: 'reduced', muted: true, ...s }, version: 1 }));
  }, p);
}

export const slot = (page: Page, id: string) => page.locator(`[data-testid=flat-view] [data-slot="${id}"]`);
export const cable = (page: Page, id: string) => page.locator(`[data-testid=flat-view] [data-cable="${id}"]`);
export const act = (page: Page, key: string) => page.locator(`[data-act="${key}"]`).first();
export const powerButton = (page: Page) => page.getByRole('button', { name: /^Power on/ }).first();
