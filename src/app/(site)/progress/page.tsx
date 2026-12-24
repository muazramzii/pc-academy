import type { Metadata } from 'next';
import { ProgressPage } from '@/components/ProgressPages';

export const metadata: Metadata = { title: 'Learning progress', description: 'Lessons, stages, missions, scores and personal bests.' };
export default function Page() { return <ProgressPage />; }
