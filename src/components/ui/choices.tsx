import { cn } from '@/lib/utils';

interface ChoicesProps<T extends string> {
  legend: string;
  hideLegend?: boolean;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  /** What the tour calls this, if it points to it. */
  tour?: string;
}

/** One choice from a few, laid out as a single row of equal parts. */
export const Choices = <T extends string>({
  legend,
  hideLegend,
  options,
  value,
  onChange,
  className,
  tour,
}: ChoicesProps<T>) => (
  <fieldset data-tour={tour} className={className}>
    <legend className={cn('mb-1.5 font-bold', hideLegend && 'sr-only')}>
      {legend}
    </legend>
    <div className="flex border-2 border-foreground">
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            'flex min-h-11 flex-1 cursor-pointer items-center justify-center px-2 text-center text-base font-bold leading-tight',
            'has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-4',
            option.value === value
              ? 'bg-foreground text-background'
              : 'hover:bg-foreground/10',
          )}
        >
          <input
            type="radio"
            className="sr-only"
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  </fieldset>
);
