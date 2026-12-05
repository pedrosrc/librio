import type { ButtonHTMLAttributes } from "react";

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
};

export function IconButton({
  label,
  type = "button",
  className = "",
  children,
  ...buttonProps
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex size-9 items-center justify-center rounded-sm text-on-surface-muted transition-colors duration-150 ease-state-change hover:bg-surface-subtle hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-pressed:text-primary disabled:pointer-events-none disabled:opacity-40 ${className}`}
      {...buttonProps}
    >
      {children}
    </button>
  );
}
