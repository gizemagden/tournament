import { Icon } from "./Icon";
import { cn } from "./cn";
import { Tag } from "./kit";
import { rowStyles, seedCls } from "./matchStyles";
import type { RowVm } from "./matchVm";

export function RowView({ row, tall }: { row: RowVm; tall?: boolean }) {
  const st = rowStyles(row.state, { tall, mine: row.mine });
  return (
    <span className={st.row}>
      <span className={seedCls}>{row.seed}</span>
      <span className={st.name}>{row.name}</span>
      {row.tag ? <Tag tone={row.tag.tone}>{row.tag.text}</Tag> : null}
      {row.games ? (
        <span className="flex gap-[3px]" aria-hidden="true">
          {row.games.map((g, i) => (
            <span
              key={i}
              className={cn(
                "size-2 rounded-[4px]",
                g === "w" ? "bg-fg" : "bg-transparent shadow-[inset_0_0_0_1.5px_var(--color-line-strong)]",
              )}
            />
          ))}
        </span>
      ) : null}
      {row.tick ? (
        <span className="flex flex-none text-accent-ink">
          <Icon name="check" size={14} stroke={3.5} />
        </span>
      ) : null}
      {row.score !== "" ? <span className={st.score}>{row.score}</span> : null}
    </span>
  );
}
