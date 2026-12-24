import type { Metadata } from 'next';
import { OsLab } from '@/components/OsLab';

export const metadata: Metadata = { title: 'System installation', description: 'Make an installer stick, choose the boot device, partition a drive and set up a simulated system.' };
export default function Page() { return <OsLab />; }
