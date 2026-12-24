import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LessonPage } from '@/components/Academy';
import { getLesson, lessons } from '@/data/lessons';

type Props = { params: Promise<{ lesson: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => lessons.map((q) => ({ lesson: q.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const q = getLesson((await params).lesson); return { title: q?.title.en, description: q?.intro.en }; }
export default async function Page({ params }: Props) { const { lesson } = await params; if (!getLesson(lesson)) notFound(); return <LessonPage key={lesson} id={lesson} />; }
