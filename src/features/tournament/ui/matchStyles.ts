import { cn } from "./cn";

export type RowState = "plain" | "win" | "lose" | "out" | "tbd" | "bye" | "adv";

/** Class names for one team row inside a match card. */
export function rowStyles(state: RowState, opts: { tall?: boolean; mine?: boolean } = {}) {
  const lost = state === "lose" || state === "out";
  return {
    row: cn(
      "flex h-[34px] items-center gap-2 pr-1 pl-2.5",
      opts.tall && "h-11",
      state === "win" && "bg-accent-soft",
      opts.mine && "rounded-[4px] shadow-[inset_0_0_0_2px_var(--color-fg)]",
    ),
    name: cn(
      "min-w-0 flex-1 truncate font-semibold",
      state === "win" && "font-extrabold",
      state === "adv" && "font-bold",
      state === "tbd" && "font-medium text-muted italic",
      state === "bye" && "text-xs font-bold tracking-[.12em] text-muted",
      lost && "line-through decoration-line-strong",
      state === "lose" && "font-medium text-muted",
    ),
    score: cn(
      "flex h-[26px] min-w-7 flex-none items-center justify-center rounded-md",
      "font-extrabold tabular-nums",
      state === "win" && "bg-accent text-on-accent",
      lost && "font-medium text-muted",
    ),
  };
}

export const seedCls = "w-[18px] flex-none text-caption font-bold tabular-nums text-muted";
export const cardCls = cn(
  "block w-full overflow-hidden rounded-[10px] p-0 text-left",
  "border border-line bg-surface text-fg",
  "[&>*+*]:border-t [&>*+*]:border-line",
);
/** Small caption above a match card. */
export const matchLabelCls = "mb-1 flex items-center gap-1.5 whitespace-nowrap text-caption font-semibold text-muted";
