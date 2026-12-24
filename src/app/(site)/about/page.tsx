import type { Metadata } from 'next';
import { About } from '@/components/ProgressPages';

export const metadata: Metadata = { title: 'About and credits', description: 'How the simulation works, what is simplified, and the licences used.' };
export default function Page() { return <About />; }
