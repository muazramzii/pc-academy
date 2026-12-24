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

const press = (name) => (page) => page.getByRole('button', { name }).first().click();
/** Opens the finished computer in the workshop. */
const ready = async (page) => { await page.getByRole('tab', { name: 'Build', exact: true }).click(); await page.getByTestId('load-ready').click(); };
/** Opens one guided stage with the earlier ones done, and carries out its first steps. */
const stage = (id, steps = 2) => async (page) => {
  await page.locator(`[data-stage-link="${id}"]`).click(); await page.getByTestId('prepare').click();
  for (let i = 0; i < steps; i++) {
    const act = page.locator('[data-testid=tasks] li[aria-current=step] [data-act=do], [data-testid=tasks] li[aria-current=step] [data-act=assist]').first();
    if (await act.count()) await act.click(); await page.waitForTimeout(900);
  }
};
const only = process.argv.slice(2);

const jobs = [
  ['landing', '/'],
  ['landing-exploded', '/', { steps: async (p) => { await p.getByTestId('teardown').getByRole('button').nth(6).click(); }, wait: 4500 }],
  ['demo', '/demo', { steps: press('Begin') }],
  ['guided-build', '/build'],
  ['cpu', '/build', { steps: stage('cpu', 3), wait: 4000 }],
  ['memory', '/build', { steps: stage('ram', 3), wait: 4000 }],
  ['workshop', '/workshop', { steps: ready, wait: 5000 }],
  ['boot-failure', '/bios?fault=eps', { steps: power, wait: 6000 }],
  ['bios', '/bios', { steps: async (p) => { await power(p); await p.getByRole('button', { name: 'Enter the BIOS' }).click({ timeout: 30_000 }); }, wait: 7000 }],
  ['boot-success', '/workshop', { steps: async (p) => { await ready(p); await power(p); }, wait: 16_000 }],
  ['performance', '/performance', { wait: 1500, steps: async (p) => { await p.waitForTimeout(6000); await press('Gaming')(p); await p.waitForTimeout(9000); } }],
  ['airflow', '/airflow', { wait: 16_000 }],
  ['repair-shop', '/career/lan-party', { wait: 4000 }],
  ['troubleshooting', '/troubleshoot/silent-computer'],
  ['explorer', '/explorer?part=vantage-g7'],
  ['xray', '/explorer?part=vantage-g7', { steps: press(/see.through|x-ray/i) }],
  ['compatibility', '/compatibility?example=2', { scene: false, wait: 1500, prefs: { theme: 'light' } }],
  ['lesson-malay', '/academy/air-cooling', { prefs: { theme: 'light', lang: 'ms' } }],
  ['list-view', '/troubleshoot/silent-computer', { prefs: { flat: true }, wait: 1200 }],
  ['mobile', '/build', { size: { width: 390, height: 844 }, prefs: { quality: 'medium' }, wait: 5000 }],
].filter(([name]) => !only.length || only.includes(name)).map((j) => async () => { try { await shot(...j); } catch (e) { console.log('FAILED', j[0], e.message.split('\n')[0]); process.exitCode = 1; } });
let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < jobs.length) await jobs[next++](); }));
await browser.close();
