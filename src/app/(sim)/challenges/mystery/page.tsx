import type { Metadata } from 'next';
import { Mystery } from '@/components/ChallengePlay';

export const metadata: Metadata = { title: 'Mystery fault' };
export default function Page() { return <Mystery />; }
