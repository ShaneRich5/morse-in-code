import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const Textarea = ({
  className,
  ...props
}: ComponentProps<'textarea'>) => (
  <textarea
    className={cn(
      'block w-full resize-y border-2 border-foreground bg-background px-4 py-3 text-xl leading-snug text-foreground placeholder:text-muted',
      className,
    )}
    {...props}
  />
);
