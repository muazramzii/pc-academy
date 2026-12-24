// Builds the whole site as plain files in "out", with the same security headers as the Node.js server.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
const { status } = spawnSync(process.execPath, [next, 'build'], { stdio: 'inherit', env: { ...process.env, STATIC_EXPORT: '1' } });
if (status !== 0) process.exit(status ?? 1);

// The browser asks for prefetch files by flat names such as "__next.a.b.txt". On Windows, Next.js 16.5 writes them as "__next.a/b.txt".
for (const dir of (await readdir('out', { recursive: true, withFileTypes: true })).filter((e) => e.isDirectory() && e.name.startsWith('__next.'))) {
  const from = path.join(dir.parentPath, dir.name);
  for (const file of (await readdir(from, { recursive: true, withFileTypes: true })).filter((e) => e.isFile())) {
    const full = path.join(file.parentPath, file.name);
    await rename(full, `${from}.${path.relative(from, full).split(path.sep).join('.')}`);
  }
  await rm(from, { recursive: true });
}

// The shared policy allows inline scripts, because the Node.js server cannot know them in advance. Finished files can be
// stricter: each page lists the fingerprints of its own inline scripts, and the browser refuses every other one.
let pages = 0;
for (const file of (await readdir('out', { recursive: true })).filter((f) => f.endsWith('.html'))) {
  const full = path.join('out', file); const html = await readFile(full, 'utf8');
  const prints = new Set([...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`));
  const policy = `<meta http-equiv="Content-Security-Policy" content="script-src 'self' ${[...prints].join(' ')}; object-src 'none'; base-uri 'none'"/>`;
  const start = html.match(/<meta charSet="utf-8"\/>/i); if (!start || html.slice(0, start.index).includes('<script')) throw new Error(`${file}: the policy has to come before the first script`);
  await writeFile(full, html.replace(start[0], () => start[0] + policy)); pages += 1;
}

const headers = JSON.parse(await readFile('security-headers.json', 'utf8'));
await writeFile('out/_headers', [
  '/*', ...headers.map((h) => `  ${h.key}: ${h.value}`), '',
  '/_next/static/*', '  Cache-Control: public, max-age=31536000, immutable', '',
].join('\n'));
console.log(`Static site written to out/ with a script policy on ${pages} pages`);
