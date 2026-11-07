import type { ComponentProps, ElementType, ReactNode } from "react";
import { cn } from "../cn";

const STEP_BADGE = {
  todo: "",
  done: "border-fg bg-fg text-page",
  cur: "border-accent bg-accent text-on-accent",
  bad: "border-danger bg-danger text-page",
} as const;

export function Step({
  state = "todo",
  badge,
  as: Tag = "span",
  className,
  children,
  ...rest
}: {
  state?: keyof typeof STEP_BADGE;
  badge: ReactNode;
  as?: ElementType;
  className?: string;
  children: ReactNode;
} & Omit<ComponentProps<"button">, "className" | "children">) {
  return (
    <Tag
      className={cn(
        "flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-fg",
        "no-underline",
        (state === "cur" || state === "bad") && "border border-line bg-surface",
        className,
      )}
      {...rest}
    >
      <span
        className={cn(
          "flex size-7 flex-none items-center justify-center rounded-[14px] border-2",
          "border-line-strong text-xs font-extrabold",
          STEP_BADGE[state],
        )}
      >
        {badge}
      </span>
      {children}
    </Tag>
  );
}
