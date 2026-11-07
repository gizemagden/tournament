import type { ComponentProps, ElementType, ReactNode } from "react";
import { cn } from "../cn";

export function Panel({
  as: Tag = "div",
  flush,
  className,
  ...rest
}: ComponentProps<"div"> & { as?: ElementType; flush?: boolean }) {
  return (
    <Tag
      className={cn(
        "flex flex-col rounded-2xl border border-line bg-surface",
        flush ? "gap-0 overflow-hidden" : "gap-3.5 p-5 mobile:p-4",
        className,
      )}
      {...rest}
    />
  );
}

/** Title row of a flush panel (table cards): title on the left, status on the right. */
export function PanelHeader({ className, ...rest }: ComponentProps<"div">) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-2 px-[18px] pt-4 pb-2", className)} {...rest} />
  );
}

/** Action bar pinned to the bottom of a long form. */
export function StickyFooter({ className, ...rest }: ComponentProps<"div">) {
  return (
    <div
      className={cn("sticky bottom-0 flex flex-col gap-2.5 border-t border-line bg-page pt-3 pb-2", className)}
      {...rest}
    />
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl border border-line bg-surface-2 px-3 py-2.5">
      <span className="text-caption font-bold text-muted">{label}</span>
      <b className="font-display text-2xl leading-[1.1]">{value}</b>
    </div>
  );
}

export function Topbar({ className, ...rest }: ComponentProps<"header">) {
  return (
    <header
      className={cn(
        "relative z-5 flex flex-wrap items-center gap-3.5 border-b border-line bg-surface",
        "px-6 py-3.5 mobile:gap-2.5 mobile:px-4 mobile:py-2.5",
        className,
      )}
      {...rest}
    />
  );
}

export function Spacer() {
  return <div className="flex-1" />;
}

export function Page({ as: Tag = "div", className, ...rest }: ComponentProps<"div"> & { as?: ElementType }) {
  return (
    <Tag
      className={cn(
        "mx-auto flex w-full max-w-[1440px] flex-wrap items-start gap-5 p-6 mobile:gap-4",
        "mobile:p-4",
        className,
      )}
      {...rest}
    />
  );
}

export function ColMain({ as: Tag = "div", className, ...rest }: ComponentProps<"div"> & { as?: ElementType }) {
  return (
    <Tag className={cn("flex min-w-0 flex-[999_1_560px] flex-col gap-4 mobile:basis-full", className)} {...rest} />
  );
}

export function ColSide({ as: Tag = "aside", className, ...rest }: ComponentProps<"div"> & { as?: ElementType }) {
  return (
    <Tag
      className={cn("flex min-w-75 flex-[1_1_340px] flex-col gap-4 mobile:min-w-0 mobile:basis-full", className)}
      {...rest}
    />
  );
}

export function Brand({ children }: { children: ReactNode }) {
  return <span className="flex items-center gap-2.5 font-extrabold">{children}</span>;
}
