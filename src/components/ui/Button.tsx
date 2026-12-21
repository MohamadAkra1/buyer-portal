import { forwardRef, type ButtonHTMLAttributes, type AnchorHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost";
type Size = "md" | "sm";

const variantClasses: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-blue-700 active:bg-blue-800 shadow-sm",
  secondary:
    "bg-white text-ink border border-line hover:bg-slate-50 active:bg-slate-100 shadow-sm",
  ghost: "bg-transparent text-accent hover:bg-accent-soft",
};

const sizeClasses: Record<Size, string> = {
  md: "min-h-11 px-4 py-2.5 text-sm",
  sm: "min-h-9 px-3 py-1.5 text-sm",
};

export interface ButtonStyleProps {
  variant?: Variant;
  size?: Size;
  className?: string;
}

const base =
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export const buttonClassName = ({
  variant = "primary",
  size = "md",
  className = "",
}: ButtonStyleProps): string =>
  [base, variantClasses[variant], sizeClasses[size], className].join(" ");

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyleProps
>(function Button({ variant, size, className, type = "button", ...props }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClassName({ variant, size, className })}
      {...props}
    />
  );
});

export const LinkButton = forwardRef<
  HTMLAnchorElement,
  AnchorHTMLAttributes<HTMLAnchorElement> & ButtonStyleProps
>(function LinkButton({ variant, size, className, ...props }, ref) {
  return (
    <a ref={ref} className={buttonClassName({ variant, size, className })} {...props} />
  );
});
