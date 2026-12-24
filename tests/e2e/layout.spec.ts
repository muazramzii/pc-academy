import { career } from '../../src/data/career';
import { expect, prefs, test } from './helpers';

const GROUPS = {
  reading: ['/', '/academy', '/academy/air-cooling', '/glossary', '/about', '/settings'],
  results: ['/progress', '/achievements', '/challenges', '/challenges/list-1', '/troubleshoot', '/career'],
  labs: ['/compatibility', '/budget', '/performance', '/bios', '/explorer'],
  simulator: ['/demo', '/workshop', '/build', '/challenges/tidy-cables', '/troubleshoot/silent-computer', '/airflow', '/os-install', '/career/' + career[0].id],
};

for (const [name, paths] of Object.entries(GROUPS)) for (const lang of ['en', 'ms'] as const) test(`${name} pages fit the screen in ${lang}`, async ({ page }) => {
  await prefs(page, { flat: true, lang });
  for (const path of paths) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('h1').first()).toBeAttached();
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(wide, `${path}: horizontal overflow in pixels`).toBeLessThanOrEqual(0);
  }
});
