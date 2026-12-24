// Builds the whole site as plain files in "out", with the same security headers as the Node.js server.
import { spawnSync } from 'node:child_process';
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

const headers = JSON.parse(await readFile('security-headers.json', 'utf8'));
await writeFile('out/_headers', [
  '/*', ...headers.map((h) => `  ${h.key}: ${h.value}`), '',
  '/_next/static/*', '  Cache-Control: public, max-age=31536000, immutable', '',
].join('\n'));
console.log('Static site written to out/');
