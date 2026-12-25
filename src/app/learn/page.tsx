import type { Metadata } from 'next';
import { Learn } from '@/views/learn';

export const metadata: Metadata = {
  title: 'Learn',
  description:
    'Learn to read Morse code by ear, two characters at a time, in 20 short lessons.',
};

const LearnPage = () => <Learn />;

export default LearnPage;
