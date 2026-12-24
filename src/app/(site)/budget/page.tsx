import type { Metadata } from 'next';
import { BudgetBuilder } from '@/components/BudgetBuilder';

export const metadata: Metadata = { title: 'PC budget builder', description: 'Plan a computer in ringgit with fictional prices: allocation, compatibility, power, upgrades and trade-offs.' };
export default function Page() { return <BudgetBuilder />; }
