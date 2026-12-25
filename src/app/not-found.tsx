import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

const NotFound = () => (
  <div className="field-yellow flex flex-1 flex-col justify-center py-12">
    <div className="wrap">
      <h1>There’s nothing at this address</h1>
      <p className="mt-3 text-lg">The link may be old or mistyped.</p>
      <Link href="/" className={`${buttonVariants()} mt-6`}>
        Go to the converter
      </Link>
    </div>
  </div>
);

export default NotFound;
