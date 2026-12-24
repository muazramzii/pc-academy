import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MissionPlay } from '@/components/sim/Mission';
import { career, getJob } from '@/data/career';

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => career.map((j) => ({ id: j.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const j = getJob((await params).id); return { title: j?.title.en, description: j?.complaint.en }; }
export default async function Page({ params }: Props) { const { id } = await params; if (!getJob(id)) notFound(); return <MissionPlay key={id} id={id} career />; }
