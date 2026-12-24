import type { Metadata } from 'next';
import { TidyCables } from '@/components/ChallengePlay';

export const metadata: Metadata = { title: 'Tidy cables' };
export default function Page() { return <TidyCables />; }
