import type { Metadata } from 'next';
import { Demo } from '@/components/Demo';

export const metadata: Metadata = { title: 'Interactive demo', description: 'Assemble a computer, meet a real fault, repair it and start it up. About four minutes, no account.' };
export default function Page() { return <Demo />; }
