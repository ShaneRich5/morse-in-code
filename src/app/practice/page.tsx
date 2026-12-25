import type { Metadata } from 'next';
import { Practice } from '@/views/practice';

export const metadata: Metadata = {
  title: 'Practice',
  description:
    'Drill Morse letters and words: listen, read, watch a lamp, or send them yourself.',
};

const PracticePage = () => <Practice />;

export default PracticePage;
