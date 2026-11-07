import type { ComponentProps, ReactNode, Ref } from "react";
import { cn } from "../cn";

interface DialogProps {
  role?: "dialog" | "alertdialog";
  labelledBy: string;
  onClose: () => void;
  wide?: boolean;
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

export function Dialog({ role = "dialog", labelledBy, onClose, wide, ref, children }: DialogProps) {
  return (
    <div
      className={cn("fixed inset-0 z-60 flex items-center justify-center overflow-y-auto", "bg-[rgba(5,8,12,.62)] p-4")}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={cn(
          "flex max-h-[calc(100svh-32px)] w-full max-w-[480px] flex-col gap-4",
          "overflow-y-auto rounded-[20px] border border-line bg-surface p-[22px] text-fg",
          "shadow-pop",
          wide && "max-w-[560px]",
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function DialogActions({ column, className, ...rest }: ComponentProps<"div"> & { column?: boolean }) {
  return <div className={cn("flex flex-wrap gap-2.5 [&>button]:flex-1", column && "flex-col", className)} {...rest} />;
}
