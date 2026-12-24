import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { KnowledgeTest, ListChallenge } from '@/components/Challenges';
import { getList, knowledge, lists } from '@/data/challenges';

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => [...lists.map((c) => ({ id: c.id })), { id: knowledge.id }];
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { id } = await params; return { title: (getList(id) ?? knowledge).title.en }; }
export default async function Page({ params }: Props) { const { id } = await params; if (id === knowledge.id) return <KnowledgeTest />; if (!getList(id)) notFound(); return <ListChallenge key={id} id={id} />; }
