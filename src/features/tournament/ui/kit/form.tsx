import type { ComponentProps, ReactNode } from "react";
import { cn } from "../cn";

export const inputCls =
  "min-h-11 w-full rounded-[10px] border border-line-strong bg-surface-2 px-3 text-body-lg font-semibold text-fg";

export function Input({
  center,
  bad,
  className,
  ...rest
}: ComponentProps<"input"> & { center?: boolean; bad?: boolean }) {
  return (
    <input
      className={cn(inputCls, center && "text-center font-extrabold", bad && "border-2 border-danger", className)}
      {...rest}
    />
  );
}

export function Textarea({ className, ...rest }: ComponentProps<"textarea">) {
  return <textarea className={cn(inputCls, "min-h-35 resize-y py-2.5 leading-normal", className)} {...rest} />;
}

export function Field({ className, ...rest }: ComponentProps<"label">) {
  return <label className={cn("flex flex-col gap-1 text-xs font-semibold text-muted", className)} {...rest} />;
}

/** The sliding track of an on/off switch. */
export function SwitchTrack({ on }: { on: boolean }) {
  return (
    <span
      className={cn(
        "relative h-7 w-12 flex-none rounded-[14px] border border-line-strong bg-surface-3",
        on && "border-accent bg-accent",
      )}
    >
      <span
        className={cn(
          "absolute top-[3px] size-5 rounded-[10px] bg-muted transition-[left] duration-150",
          on ? "left-[23px] bg-on-accent" : "left-[3px]",
        )}
      />
    </span>
  );
}

interface StepperShellProps {
  label: string;
  minusLabel: string;
  plusLabel: string;
  onMinus: () => void;
  onPlus: () => void;
  minusDisabled?: boolean;
  plusDisabled?: boolean;
  /** the current value (a status span or an input) */
  children: ReactNode;
  icons: { minus: ReactNode; plus: ReactNode };
}

const stepBtn =
  "flex size-12 items-center justify-center rounded-xl border border-line-strong bg-surface p-0 text-fg disabled:opacity-40";
export const stepValue = "min-w-11 text-center font-display text-[32px] font-extrabold";

export function StepperShell({
  label,
  minusLabel,
  plusLabel,
  onMinus,
  onPlus,
  minusDisabled,
  plusDisabled,
  children,
  icons,
}: StepperShellProps) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label={label}>
      <button type="button" className={stepBtn} aria-label={minusLabel} disabled={minusDisabled} onClick={onMinus}>
        {icons.minus}
      </button>
      {children}
      <button type="button" className={stepBtn} aria-label={plusLabel} disabled={plusDisabled} onClick={onPlus}>
        {icons.plus}
      </button>
    </div>
  );
}
