import type { Metadata } from 'next';
import { Send } from '@/views/send';

export const metadata: Metadata = {
  title: 'Send a message',
  description: 'Send a message in Morse with sound, light or a buzz.',
};

const SendPage = () => <Send />;

export default SendPage;
