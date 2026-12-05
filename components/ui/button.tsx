import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "tertiary";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

const baseClassName =
  "inline-flex items-center justify-center gap-2 rounded-sm py-2 text-label-lg transition-colors duration-150 ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40";

const variantClassNames: Record<ButtonVariant, string> = {
  primary: "px-4 bg-primary text-on-primary hover:opacity-90",
  secondary:
    "px-4 border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle",
  tertiary:
    "px-3 text-on-surface-muted hover:bg-surface-subtle hover:text-on-surface",
};

export function buttonClassName(variant: ButtonVariant = "primary") {
  return `${baseClassName} ${variantClassNames[variant]}`;
}

export function Button({
  variant = "primary",
  type = "button",
  className = "",
  ...buttonProps
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${buttonClassName(variant)} ${className}`}
      {...buttonProps}
    />
  );
}
