// Measures download size, paint times and drawing cost of the main pages of a running site.
// BASE_URL sets the address (default http://127.0.0.1:3100). PW_CHANNEL=chrome uses the installed browser.
import { chromium } from '@playwright/test';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:3100';
const paths = process.argv.slice(2).length ? process.argv.slice(2) : ['/', '/demo', '/workshop', '/explorer', '/performance', '/academy'];
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined, args: ['--ignore-gpu-blocklist', '--enable-gpu'] });

// Counts what WebGL is asked to draw. It works on any version of the site because it wraps the browser's own functions.
const probe = () => {
  const s = (window.__gl = { calls: 0, tris: 0, frames: 0, renderer: '' });
  const P = WebGL2RenderingContext.prototype;
  for (const [name, count, inst] of [['drawElements', 1, -1], ['drawArrays', 2, -1], ['drawElementsInstanced', 1, 4], ['drawArraysInstanced', 2, 3]]) {
    const old = P[name];
    P[name] = function (...a) { s.calls++; if (a[0] === 4) s.tris += (a[count] / 3) * (inst < 0 ? 1 : a[inst]); return old.apply(this, a); };
  }
  const tick = () => { s.frames++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  window.__lcp = 0; window.__cls = 0;
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
};

const rows = [];
for (const path of paths) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(() => { if (!localStorage.getItem('pc-academy-settings')) localStorage.setItem('pc-academy-settings', JSON.stringify({ state: { muted: true, quality: 'high' }, version: 1 })); });
  await context.addInitScript(probe);
  const page = await context.newPage(); const cdp = await context.newCDPSession(page); await cdp.send('Network.enable');
  let js = 0; let all = 0; const type = new Map();
  cdp.on('Network.responseReceived', (e) => type.set(e.requestId, e.type));
  cdp.on('Network.loadingFinished', (e) => { all += e.encodedDataLength; if (type.get(e.requestId) === 'Script') js += e.encodedDataLength; });
  const t0 = Date.now(); await page.goto(base + path, { waitUntil: 'load' });
  const scene = page.locator('canvas[data-ready]').first();
  const has = await scene.waitFor({ timeout: 25_000 }).then(() => true, () => false); const ready = has ? Date.now() - t0 : null;
  await page.waitForTimeout(3000);
  const sample = () => page.evaluate(() => ({ ...window.__gl, t: performance.now() }));
  const a = await sample(); await page.waitForTimeout(3000); const b = await sample();
  const frames = b.frames - a.frames;
  const web = await page.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: +window.__cls.toFixed(3), fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0), heapMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6) }));
  rows.push({ path, jsKB: Math.round(js / 1024), allKB: Math.round(all / 1024), fcp: web.fcp, lcp: web.lcp, cls: web.cls, sceneReady: ready, fps: Math.round((frames / (b.t - a.t)) * 1000), drawCallsPerFrame: Math.round((b.calls - a.calls) / frames), trianglesPerFrame: Math.round((b.tris - a.tris) / frames), heapMB: web.heapMB });
  await context.close();
}
await browser.close();
console.table(rows);
if (process.env.OUT) { const { writeFile } = await import('node:fs/promises'); await writeFile(process.env.OUT, JSON.stringify(rows, null, 2)); }
