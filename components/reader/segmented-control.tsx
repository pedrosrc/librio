import { useId } from "react";

type SegmentedOption<Value> = {
  value: Value;
  label: string;
  /** Renders the option in a palette, to preview a theme. */
  previewTheme?: string;
};

type SegmentedControlProps<Value> = {
  legend: string;
  options: readonly SegmentedOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
};

/** A row of radio buttons styled as segments; native radios keep arrow-key navigation. */
export function SegmentedControl<Value extends string | number>({
  legend,
  options,
  value,
  onChange,
}: SegmentedControlProps<Value>) {
  const name = useId();

  return (
    <fieldset className="space-y-1.5">
      <legend className="text-label-sm uppercase tracking-wider text-on-surface-muted">{legend}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-1.5">
        {options.map((option) => (
          <label
            key={option.value}
            data-theme={option.previewTheme}
            className="flex cursor-pointer items-center justify-center rounded-sm border border-outline bg-background px-2 py-1.5 text-label-lg text-on-surface transition-colors duration-150 hover:border-outline-strong has-checked:border-primary has-checked:ring-1 has-checked:ring-primary has-focus-visible:ring-2 has-focus-visible:ring-primary"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
