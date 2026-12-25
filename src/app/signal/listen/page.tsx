import type { Metadata } from 'next';
import { Listen } from '@/views/listen';

export const metadata: Metadata = {
  title: 'Listen for a message',
  description: 'Hear Morse through the microphone and see it spelled out.',
};

const ListenPage = () => <Listen />;

export default ListenPage;
