import type { Metadata } from 'next';
import { AcademyIndex } from '@/components/Academy';

export const metadata: Metadata = { title: 'Learning academy', description: 'Eight courses on computer hardware, with 3D models, diagrams, exercises and knowledge checks.' };
export default function Page() { return <AcademyIndex />; }
