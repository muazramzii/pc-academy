import type { Metadata } from 'next';
import { SettingsPage } from '@/components/ProgressPages';

export const metadata: Metadata = { title: 'Settings', description: 'Language, theme, graphics quality, sound and accessibility.' };
export default function Page() { return <SettingsPage />; }
