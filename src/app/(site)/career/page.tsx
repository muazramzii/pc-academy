import type { Metadata } from 'next';
import { CareerBoard } from '@/components/CareerBoard';

export const metadata: Metadata = { title: 'Repair shop', description: 'Take repair jobs from customers, work through them like a technician, and move up from trainee to master.' };
export default function Page() { return <CareerBoard />; }
