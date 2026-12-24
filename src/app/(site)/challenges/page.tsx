import type { Metadata } from 'next';
import { ChallengeIndex } from '@/components/Challenges';

export const metadata: Metadata = { title: 'Challenge center', description: 'Workshop challenges, broken parts lists and a knowledge test.' };
export default function Page() { return <ChallengeIndex />; }
