import type { Metadata } from 'next';
import { FlawlessBuild } from '@/components/ChallengePlay';

export const metadata: Metadata = { title: 'Flawless build' };
export default function Page() { return <FlawlessBuild />; }
