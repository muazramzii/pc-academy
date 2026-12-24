// Runs the standalone production server. Next.js leaves static files out of the standalone folder, so they are copied in first.
import { cp, access } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const out = path.join(root, '.next', 'standalone');
try { await access(path.join(out, 'server.js')); } catch { console.error('No production build found. Run "npm run build" first.'); process.exit(1); }
await cp(path.join(root, '.next', 'static'), path.join(out, '.next', 'static'), { recursive: true, force: true });
await cp(path.join(root, 'public'), path.join(out, 'public'), { recursive: true, force: true }).catch((e) => { if (e.code !== 'ENOENT') throw e; });
process.env.HOSTNAME ??= '127.0.0.1';
await import(pathToFileURL(path.join(out, 'server.js')).href);
