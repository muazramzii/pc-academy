import type { Metadata } from 'next';
import { Workshop } from '@/components/Workshop';

export const metadata: Metadata = { title: 'Free build workshop' };
export default function Page() { return <Workshop />; }
