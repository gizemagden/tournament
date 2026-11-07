import type { ComponentProps } from "react";
import { cn } from "../cn";

export function Seg({ full, className, ...rest }: ComponentProps<"div"> & { full?: boolean }) {
  return (
    <div
      className={cn(
        "gap-1 rounded-xl border border-line bg-surface-2 p-1",
        full ? "grid w-full auto-cols-fr grid-flow-col" : "inline-grid grid-flow-col",
        className,
      )}
      {...rest}
    />
  );
}

export function SegButton({ on, className, type = "button", ...rest }: ComponentProps<"button"> & { on?: boolean }) {
  return (
    <button
      type={type}
      className={cn(
        "flex min-h-10 items-center justify-center gap-1.5 rounded-[9px] px-3.5",
        "text-body-sm font-bold text-muted no-underline",
        on && "bg-surface text-fg shadow-[0_0_0_1px_var(--color-line-strong)]",
        className,
      )}
      {...rest}
    />
  );
}

export function Chip({
  on,
  large,
  className,
  type = "button",
  ...rest
}: ComponentProps<"button"> & { on?: boolean; large?: boolean }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-10 flex-none items-center gap-1.5 rounded-[20px] border",
        "border-line bg-surface px-3.5 text-body-sm font-bold whitespace-nowrap text-fg",
        "disabled:opacity-50",
        large && "h-11 rounded-[22px] px-4",
        on && "border-fg bg-fg text-page",
        className,
      )}
      {...rest}
    />
  );
}

export function Pill({ on, className, type = "button", ...rest }: ComponentProps<"button"> & { on?: boolean }) {
  return (
    <button
      type={type}
      className={cn(
        "h-11 min-w-14 rounded-[10px] border border-line bg-surface-2 px-3 font-bold text-fg",
        on && "border-fg bg-fg text-page",
        className,
      )}
      {...rest}
    />
  );
}

/** Selectable list option (also used for quick-fix and winner pickers). */
export function Option({
  on,
  win,
  className,
  type = "button",
  ...rest
}: ComponentProps<"button"> & { on?: boolean; win?: boolean }) {
  return (
    <button
      type={type}
      className={cn(
        "flex min-h-14 w-full items-center justify-between gap-2 rounded-xl border-2",
        "border-line bg-surface-2 px-3 py-2 text-left text-fg",
        on && (win ? "border-accent bg-accent-soft" : "border-fg bg-surface"),
        className,
      )}
      {...rest}
    />
  );
}
