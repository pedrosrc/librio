import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "tertiary" | "danger";

type ButtonSize = "sm" | "md";

type ButtonStyleOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  ButtonStyleOptions;

const baseClassName =
  "inline-flex items-center justify-center gap-2 rounded-sm text-label-lg transition-colors duration-150 ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40";

const variantClassNames: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:opacity-90",
  secondary:
    "border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle",
  tertiary:
    "text-on-surface-muted hover:bg-surface-subtle hover:text-on-surface",
  danger: "bg-error text-on-error hover:opacity-90",
};

const sizeClassNames: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5",
  md: "px-4 py-2",
};

export function buttonClassName({
  variant = "primary",
  size = "md",
}: ButtonStyleOptions = {}) {
  return `${baseClassName} ${variantClassNames[variant]} ${sizeClassNames[size]}`;
}

export function Button({
  variant,
  size,
  type = "button",
  className = "",
  ...buttonProps
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${buttonClassName({ variant, size })} ${className}`}
      {...buttonProps}
    />
  );
}
