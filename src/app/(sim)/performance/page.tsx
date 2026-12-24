import type { Metadata } from 'next';
import { PerformanceLab } from '@/components/PerformanceLab';

export const metadata: Metadata = { title: 'Performance lab', description: 'Simulated heat, power and bottlenecks for different computers and workloads.' };
export default function Page() { return <PerformanceLab />; }
