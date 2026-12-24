import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/manrope';
import './globals.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: { default: 'PC Academy: build, learn and diagnose computers in 3D', template: '%s | PC Academy' },
  description: 'A free 3D simulator that teaches how computers work, how to assemble one, and how to find faults. No account needed.',
};
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: dark)', color: '#08090c' }, { media: '(prefers-color-scheme: light)', color: '#f4f5f7' }] };

/* Applies the saved theme before first paint, so light-theme users never see a dark flash. */
const early = `try{var s=JSON.parse(localStorage.getItem('pc-academy-settings')||'{}').state||{},h=document.documentElement;h.dataset.theme=s.theme==='light'?'light':'dark';if(s.lang==='ms')h.lang='ms';if(s.highContrast)h.dataset.contrast='high';if(s.motion)h.dataset.motion=s.motion;if(s.textScale)h.style.setProperty('--text-scale',s.textScale)}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: early }} /></head>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
