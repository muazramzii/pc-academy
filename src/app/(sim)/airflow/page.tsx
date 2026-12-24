import type { Metadata } from 'next';
import { AirflowLab } from '@/components/AirflowLab';

export const metadata: Metadata = { title: 'Airflow lab', description: 'Turn case fans, open the side panel and watch simulated temperatures react.' };
export default function Page() { return <AirflowLab />; }
