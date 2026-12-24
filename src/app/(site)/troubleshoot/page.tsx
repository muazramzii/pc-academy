import type { Metadata } from 'next';
import { MissionList } from '@/components/MissionList';

export const metadata: Metadata = { title: 'Troubleshooting lab', description: '25 broken computers to diagnose and repair in 3D.' };
export default function Page() { return <MissionList />; }
