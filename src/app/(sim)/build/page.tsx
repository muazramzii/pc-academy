import type { Metadata } from 'next';
import { Guided } from '@/components/Guided';

export const metadata: Metadata = { title: 'Guided build', description: 'Build a computer in 17 stages, with checks, demonstrations and explanations at each step.' };
export default function Page() { return <Guided />; }
