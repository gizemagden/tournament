import type { ComponentProps } from "react";
import { cn } from "../cn";

const TAG_TONE = {
  neutral: "bg-surface-3 text-fg",
  accent: "bg-accent-soft text-accent-ink",
  warn: "bg-warn-soft text-warn",
  live: "bg-info-soft text-info",
  danger: "bg-danger-soft text-danger",
  inverse: "bg-fg text-page",
} as const;
export type TagTone = keyof typeof TAG_TONE;

export function Tag({ tone = "neutral", className, ...rest }: ComponentProps<"span"> & { tone?: TagTone }) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] flex-none items-center gap-1 rounded-md px-2 text-micro",
        "font-extrabold tracking-[.07em] whitespace-nowrap uppercase",
        TAG_TONE[tone],
        className,
      )}
      {...rest}
    />
  );
}

const NOTE_TONE = {
  neutral: "border-line bg-surface-2",
  warn: "border-transparent bg-warn-soft",
  danger: "border-transparent bg-danger-soft",
  accent: "border-transparent bg-accent-soft font-bold",
} as const;

export function Note({
  tone = "neutral",
  className,
  ...rest
}: ComponentProps<"div"> & { tone?: keyof typeof NOTE_TONE }) {
  return <div className={cn("rounded-xl border px-3 py-2.5 text-body-sm", NOTE_TONE[tone], className)} {...rest} />;
}

/** Small square showing a position number. */
export const rankBadge =
  "flex size-[26px] flex-none items-center justify-center rounded-[7px] bg-surface-3 text-xs font-extrabold";
