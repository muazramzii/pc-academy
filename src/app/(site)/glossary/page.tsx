import type { Metadata } from 'next';
import { Glossary } from '@/components/Glossary';

export const metadata: Metadata = { title: 'Hardware glossary', description: 'Short definitions of computer hardware terms in English and Bahasa Melayu.' };
export default function Page() { return <Glossary />; }
