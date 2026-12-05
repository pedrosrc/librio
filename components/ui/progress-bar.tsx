type ProgressBarProps = {
  value: number;
  label: string;
};

/** A thin progress track; `value` goes from 0 to 100. */
export function ProgressBar({ value, label }: ProgressBarProps) {
  const clampedValue = Math.min(100, Math.max(0, value));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clampedValue)}
      className="h-1 w-full overflow-hidden rounded-full bg-outline"
    >
      <div
        className="h-full rounded-full bg-primary transition-[width] duration-150 ease-state-change"
        style={{ width: `${clampedValue}%` }}
      />
    </div>
  );
}
