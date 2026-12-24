import type { Metadata } from 'next';
import { Achievements } from '@/components/ProgressPages';

export const metadata: Metadata = { title: 'Achievements', description: 'What you have earned and what is left.' };
export default function Page() { return <Achievements />; }
