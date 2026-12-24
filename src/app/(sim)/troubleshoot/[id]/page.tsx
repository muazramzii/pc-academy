import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MissionPlay } from '@/components/sim/Mission';
import { getMission, missions } from '@/data/missions';

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => missions.map((m) => ({ id: m.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const m = getMission((await params).id); return { title: m?.title.en, description: m?.complaint.en }; }
export default async function Page({ params }: Props) { const { id } = await params; if (!getMission(id)) notFound(); return <MissionPlay key={id} id={id} />; }
