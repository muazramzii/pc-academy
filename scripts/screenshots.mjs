// Takes the README screenshots from the running production server (npm run build && npm start).
// BASE_URL changes the address. PW_CHANNEL=chrome or msedge uses an installed browser.
import { chromium } from '@playwright/test';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:3000';
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined, args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });

/** Opens one page with its own settings, runs the steps and saves the picture. */
async function shot(name, path, { prefs = {}, size = { width: 1440, height: 900 }, steps, wait = 3500, scene = !prefs.flat } = {}) {
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1, isMobile: size.width < 700, hasTouch: size.width < 700 });
  await context.addInitScript((s) => localStorage.setItem('pc-academy-settings', JSON.stringify({ state: { muted: true, quality: 'high', ...s }, version: 1 })), prefs);
  const page = await context.newPage();
  await page.goto(base + path);
  if (scene) await page.locator('canvas[data-ready]').first().waitFor({ timeout: 40_000 });
  await steps?.(page);
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `docs/screenshots/${name}.png` });
  await context.close();
  console.log(name);
}
const power = (page) => page.getByRole('button', { name: /^Power on/ }).first().click();
const scroll = (y) => (page) => page.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), y);

const jobs = [
  () => shot('landing', '/'),
  () => shot('landing-exploded', '/', { steps: scroll(1150) }),
  () => shot('demo', '/demo', { steps: (p) => p.getByRole('button', { name: 'Begin' }).click() }),
  () => shot('guided-build', '/build'),
  () => shot('workshop', '/compatibility', { scene: false, wait: 5000, steps: async (p) => { await p.getByTestId('open-build').click(); await p.waitForURL('**/workshop'); } }),
  () => shot('boot-failure', '/bios?fault=eps', { steps: power, wait: 6000 }),
  () => shot('bios', '/bios', { steps: async (p) => { await power(p); await p.getByRole('button', { name: 'Enter the BIOS' }).click({ timeout: 30_000 }); }, wait: 7000 }),
  () => shot('performance', '/performance', { wait: 1500, steps: async (p) => { await p.waitForTimeout(6000); await p.getByRole('button', { name: 'Gaming' }).click(); await p.waitForTimeout(9000); } }),
  () => shot('troubleshooting', '/troubleshoot/silent-computer'),
  () => shot('explorer', '/explorer?part=vantage-g7'),
  () => shot('compatibility', '/compatibility?example=2', { scene: false, wait: 1500, prefs: { theme: 'light' } }),
  () => shot('lesson-malay', '/academy/air-cooling', { prefs: { theme: 'light', lang: 'ms' } }),
  () => shot('list-view', '/troubleshoot/silent-computer', { prefs: { flat: true }, wait: 1200 }),
  () => shot('mobile', '/demo', { size: { width: 390, height: 844 }, prefs: { quality: 'medium' } }),
];
let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < jobs.length) await jobs[next++](); }));
await browser.close();
