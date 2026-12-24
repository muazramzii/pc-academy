import type { Metadata } from 'next';
import { BiosLab } from '@/components/BiosLab';

export const metadata: Metadata = { title: 'BIOS and boot simulator', description: 'Watch each start-up state, cause a fault and open a simulated BIOS.' };
export default function Page() { return <BiosLab />; }
