import type { Match, Resolved, Tournament } from "../model/types.ts";
import { cn } from "./cn";
import { RowView } from "./RowView";
import { cardVm } from "./matchVm";

interface Props {
  t: Tournament;
  m: Match;
  r: Resolved;
  follow: string | null;
  nextId: string | null;
  onOpen?: (m: Match) => void;
  tall?: boolean;
}

export function MatchCard({ t, m, r, follow, nextId, onOpen, tall }: Props) {
  const vm = cardVm(t, m, r, follow, nextId);
  const rows = vm.rows.map((row, i) => <RowView key={i} row={row} tall={tall} />);
  const note = vm.note ? (
    <span className="block border-t border-line bg-surface-2 px-2.5 py-[3px] text-caption font-bold text-muted">
      {vm.note}
    </span>
  ) : null;
  if (vm.isBye || !onOpen) {
    return (
      <div className={vm.cls} role="group" aria-label={vm.aria}>
        {rows}
        {note}
      </div>
    );
  }
  return (
    <button
      type="button"
      className={cn(vm.cls, "hover:border-line-strong")}
      aria-label={vm.aria}
      onClick={() => onOpen(m)}
    >
      {rows}
      {note}
    </button>
  );
}
