import type { Metadata } from 'next';
import { CompatLab } from '@/components/CompatLab';

export const metadata: Metadata = { title: 'Compatibility lab', description: 'Check sockets, memory, clearance, connectors and power before you build.' };
export default function Page() { return <CompatLab />; }
