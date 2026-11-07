import type { ComponentProps } from "react";
import { cn } from "../cn";

type ButtonProps = ComponentProps<"button"> & {
  variant?: "default" | "primary" | "danger";
  size?: "md" | "lg";
  block?: boolean;
};

export function Button({ variant = "default", size = "md", block, className, type = "button", ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border",
        "border-line bg-surface px-[18px] font-extrabold whitespace-nowrap text-fg",
        "no-underline hover:border-line-strong disabled:border-surface-3",
        "disabled:bg-surface-3 disabled:text-muted",
        variant === "primary" && "border-accent bg-accent text-on-accent hover:border-accent",
        variant === "danger" && "text-danger",
        size === "lg" && "min-h-14 rounded-[14px] text-base",
        block && "w-full",
        className,
      )}
      {...rest}
    />
  );
}

export function IconButton({ className, type = "button", ...rest }: ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex size-11 flex-none items-center justify-center rounded-xl border",
        "border-line bg-surface p-0 font-bold text-fg hover:border-line-strong",
        "disabled:opacity-40",
        className,
      )}
      {...rest}
    />
  );
}

/** Square button without a frame, for row actions. */
export const iconGhost = "size-9 border-0 bg-transparent";
