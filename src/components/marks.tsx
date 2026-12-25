import { spoken } from '@/lib/morse';
import { cn } from '@/lib/utils';

interface MarksProps {
  pattern: string;
  /** Width of one dot, in px or as CSS. Dashes are three long, as in the sound. */
  size?: number | string;
  /** Which mark is sounding now. */
  active?: number;
  className?: string;
}

/** A pattern drawn to scale, so that what you see matches what you hear. */
export const Marks = ({
  pattern,
  size = 10,
  active,
  className,
}: MarksProps) => {
  const dot = typeof size === 'number' ? `${size}px` : size;
  return (
    <span
      role="img"
      aria-label={spoken(pattern)}
      className={cn('inline-flex items-center', className)}
      style={{ gap: dot, height: dot }}
    >
      {pattern.split('').map((mark, i) => (
        <span
          key={i}
          data-mark={mark}
          className={cn(
            'block shrink-0 bg-current transition-transform duration-75',
            active === i && 'scale-y-[1.7]',
          )}
          style={{
            width: mark === '-' ? `calc(${dot} * 3)` : dot,
            height: dot,
            borderRadius: `calc(${dot} / 2)`,
          }}
        />
      ))}
    </span>
  );
};
