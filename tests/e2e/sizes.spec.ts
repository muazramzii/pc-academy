import { expect, test } from '@playwright/test';
import { prefs } from './helpers';

// Bahasa Melayu has the longer words, so it is the harder case.
const SIZES = [[360, 800], [390, 844], [768, 1024], [1024, 768], [1366, 768], [1920, 1080]];
const PAGES = ['/', '/explorer', '/compatibility', '/budget', '/academy', '/academy/air-cooling', '/progress', '/settings'];
const TOOLS = ['/demo', '/build', '/workshop', '/bios', '/airflow', '/performance', '/troubleshoot/silent-computer'];

for (const [width, height] of SIZES) {
  test(`every kind of page fits ${width} × ${height}`, async ({ page }) => {
    test.slow(); await page.setViewportSize({ width, height }); await prefs(page, { lang: 'ms' });
    for (const path of [...PAGES, ...TOOLS]) {
      await page.goto(path); await expect(page.locator('h1').first()).toBeAttached();
      const seen = await page.evaluate(() => {
        const w = document.documentElement.clientWidth; const h = document.documentElement.clientHeight;
        const cut = [...document.querySelectorAll('main button, main a, main input, main select')].filter((e) => {
          const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.right <= w + 1) return false;
          for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return false;
          return true;
        }).map((e) => (e.textContent || e.getAttribute('aria-label') || e.tagName).slice(0, 40));
        return { wide: document.documentElement.scrollWidth - w, tall: document.documentElement.scrollHeight - h, cut };
      });
      expect(seen.wide, `${path}: horizontal overflow in pixels`).toBeLessThanOrEqual(0);
      expect(seen.cut, `${path}: controls cut off at the right`).toEqual([]);
      if (TOOLS.includes(path)) expect(seen.tall, `${path}: the simulator fills the screen without scrolling`).toBeLessThanOrEqual(1);
    }
  });
}
