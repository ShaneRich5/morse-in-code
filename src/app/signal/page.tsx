import type { Metadata } from 'next';
import { Signal } from '@/views/signal';

export const metadata: Metadata = {
  title: 'Signal another phone',
  description:
    'Send Morse from one phone to another with sound, light or a buzz. No internet needed.',
};

const SignalPage = () => <Signal />;

export default SignalPage;
