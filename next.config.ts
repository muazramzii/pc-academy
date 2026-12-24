import type { NextConfig } from 'next';
import securityHeaders from './security-headers.json';

// The development server compiles in the browser and needs more freedom than the finished site.
const headers = process.env.NODE_ENV === 'development' ? securityHeaders.filter((h) => h.key !== 'Content-Security-Policy') : securityHeaders;

const shared: NextConfig = { reactStrictMode: true, poweredByHeader: false, transpilePackages: ['three'] };

// Every page can be built ahead of time, so the site also works as plain files.
// "npm run build:static" uses that for Cloudflare. "npm run build" makes the Node.js server used by Docker.
const nextConfig: NextConfig = process.env.STATIC_EXPORT === '1'
  ? { ...shared, output: 'export' }
  : { ...shared, output: 'standalone', headers: async () => [{ source: '/:path*', headers }] };

export default nextConfig;
