import { cn } from "../cn";
import type { ReactNode } from "react";
import { Icon } from "../Icon";
import { Seg, SegButton, StepperShell, stepValue, SwitchTrack } from "../kit";

interface SettingSwitchProps {
  on: boolean;
  onChange: (v: boolean) => void;
  title: string;
  help: string;
  disabled?: boolean;
}

export function SettingSwitch({ on, onChange, title, help, disabled }: SettingSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      className={cn(
        "flex min-h-12 w-full items-center justify-between gap-2.5 border-0",
        "bg-transparent p-0 text-left text-fg disabled:opacity-55",
      )}
      onClick={() => onChange(!on)}
    >
      <span className="flex flex-col">
        <span className="font-bold">{title}</span>
        <span className="text-xs text-muted">{help}</span>
      </span>
      <span className="flex items-center gap-2">
        <span className="w-6 text-xs font-bold">{on ? "On" : "Off"}</span>
        <SwitchTrack on={on} />
      </span>
    </button>
  );
}

interface SegmentedFieldProps<T> {
  value: T;
  options: Array<[T, string]>;
  onChange: (v: T) => void;
  label: string;
}

/** A labelled group of mutually exclusive buttons. */
export function SegmentedField<T extends string | number>({ value, options, onChange, label }: SegmentedFieldProps<T>) {
  return (
    <Seg full role="radiogroup" aria-label={label}>
      {options.map(([key, text]) => (
        <SegButton
          key={String(key)}
          role="radio"
          aria-checked={value === key}
          on={value === key}
          onClick={() => onChange(key)}
        >
          {text}
        </SegButton>
      ))}
    </Seg>
  );
}

interface CountStepperProps {
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
  label: string;
}

export function CountStepper({ value, min, max, onChange, label }: CountStepperProps) {
  return (
    <StepperShell
      label={label}
      minusLabel={`Fewer ${label}`}
      plusLabel={`More ${label}`}
      minusDisabled={value <= min}
      plusDisabled={value >= max}
      onMinus={() => onChange(value - 1)}
      onPlus={() => onChange(value + 1)}
      icons={{ minus: <Icon name="minus" size={16} stroke={2.6} />, plus: <Icon name="plus" size={16} stroke={2.6} /> }}
    >
      <span className={stepValue} role="status" aria-label={`${value} ${label}`}>
        {value}
      </span>
    </StepperShell>
  );
}

interface SettingRowProps {
  title: string;
  help: string;
  children: ReactNode;
}

/** Label and help text on the left, the control on the right. */
export function SettingRow({ title, help, children }: SettingRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="flex flex-col">
        <b>{title}</b>
        <span className="text-xs text-muted">{help}</span>
      </span>
      {children}
    </div>
  );
}
