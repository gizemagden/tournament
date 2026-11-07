import { Fragment, useState } from "react";
import type { Match, Resolved, StandRow, Tournament } from "../model/types.ts";
import { Icon } from "./Icon";
import { cn } from "./cn";
import { Tag } from "./kit";
import { sideName } from "./matchVm";

const FORM_CLS = {
  W: "bg-fg text-page",
  D: "bg-surface-3 text-fg",
  L: "bg-transparent text-muted shadow-[inset_0_0_0_1.5px_var(--color-line-strong)]",
} as const;

/** Rank badge: a number, or Q / ? / – once the table is settled. */
interface PosProps {
  tone?: "q" | "tie";
  className?: string;
  children: React.ReactNode;
}

export function Pos({ tone, className, children }: PosProps) {
  return (
    <span
      className={cn(
        "inline-flex size-7 items-center justify-center rounded-lg bg-surface-3",
        "text-body-sm font-extrabold",
        tone === "q" && "bg-accent text-on-accent",
        tone === "tie" && "bg-transparent text-warn shadow-[inset_0_0_0_2px_var(--color-warn)]",
        className,
      )}
    >
      {children}
    </span>
  );
}

interface TableProps {
  rows: StandRow[];
  /** number of rows that qualify (draws the dashed line under them) */
  qualify?: number;
  qualifyDecided?: boolean;
  mode: "gd" | "opp";
  follow: string | null;
  small?: boolean;
  showForm?: boolean;
  /** all matches finished: label qualified / eliminated */
  complete?: boolean;
}

export function StandingsTable({ rows, qualify = 0, mode, follow, small, showForm, complete }: TableProps) {
  const lastCut = qualify;
  const th = cn(
    "border-b-2 border-line px-1.5 py-2.5 text-center text-caption font-extrabold",
    "tracking-[.06em] whitespace-nowrap text-muted uppercase",
    small && "px-1 py-2 text-micro",
  );
  const td = cn(
    "h-12 border-b border-line px-1.5 text-center font-semibold tabular-nums",
    small && "h-[42px] px-1 text-body-sm",
  );
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={cn(th, small ? "w-9" : "w-14")}>
              <span className="sr-only">Position</span>#
            </th>
            <th className={cn(th, "text-left")}>Team</th>
            <th className={th}>P</th>
            <th className={th}>W</th>
            <th className={th}>D</th>
            <th className={th}>L</th>
            <th className={th}>GD</th>
            {mode === "opp" ? (
              <th className={th} title="Opponents' points">
                Opp
              </th>
            ) : null}
            {showForm ? <th className={cn(th, "mobile:hidden")}>Form</th> : null}
            <th className={th}>Pts</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const inQ = qualify > 0 && i < qualify;
            const isCut = qualify > 0 && i === lastCut - 1;
            const isOut = qualify > 0 && !!complete && !inQ && !r.unresolved;
            const mark = r.unresolved ? "?" : qualify > 0 && complete ? (inQ ? "Q" : "–") : String(r.rank);
            return (
              <tr
                key={r.name}
                className={cn(
                  inQ && complete && "bg-accent-soft",
                  r.unresolved && "bg-warn-soft",
                  isOut && "[&>td]:font-medium [&>td]:text-muted",
                  isCut
                    ? "[&>td]:border-b-2 [&>td]:border-dashed [&>td]:border-fg"
                    : i === rows.length - 1 && "[&>td]:border-b-0",
                  follow === r.name && "[&>td]:shadow-[inset_0_2px_0_var(--color-fg),inset_0_-2px_0_var(--color-fg)]",
                )}
              >
                <td className={td}>
                  <Pos tone={r.unresolved ? "tie" : inQ && complete ? "q" : undefined}>{mark}</Pos>
                </td>
                <td className={cn(td, "max-w-[200px] truncate text-left font-bold mobile:max-w-[120px]")}>
                  {r.name}
                  {r.tiedPts && !r.unresolved ? (
                    <Tag tone="warn" className="ml-1.5">
                      = Pts
                    </Tag>
                  ) : null}
                </td>
                <td className={td}>{r.p}</td>
                <td className={td}>{r.w}</td>
                <td className={td}>{r.d}</td>
                <td className={td}>{r.l}</td>
                <td className={td}>{r.gd > 0 ? `+${r.gd}` : r.gd < 0 ? `−${Math.abs(r.gd)}` : "0"}</td>
                {mode === "opp" ? <td className={td}>{r.opp}</td> : null}
                {showForm ? (
                  <td className={cn(td, "mobile:hidden")}>
                    <span className="inline-flex gap-[3px]" aria-label={`Form: ${r.form.join(" ") || "none"}`}>
                      {r.form.length === 0 ? (
                        <span className="text-muted">–</span>
                      ) : (
                        r.form.map((f, k) => (
                          <span
                            key={k}
                            className={cn(
                              "inline-flex size-[22px] items-center justify-center rounded-[5px] text-caption",
                              "font-extrabold",
                              FORM_CLS[f],
                            )}
                          >
                            {f}
                          </span>
                        ))
                      )}
                    </span>
                  </td>
                ) : null}
                <td className={cn(td, "text-base font-extrabold")}>{r.pts}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

interface FixtureProps {
  t?: Tournament;
  matches: Match[];
  res: Map<string, Resolved>;
  follow: string | null;
  onOpen: (m: Match) => void;
  /** which round is open by default */
  openRound?: number;
  roundLabel?: (round: number) => string;
}

/** Collapsible row header, used for rounds and group fixtures. */
interface AccordionHeaderProps {
  expanded: boolean;
  onToggle: () => void;
  first?: boolean;
  children: React.ReactNode;
}

export function AccordionHeader({ expanded, onToggle, first, children }: AccordionHeaderProps) {
  return (
    <button
      type="button"
      className={cn(
        "flex min-h-[52px] w-full items-center justify-between gap-2 border-0 border-t",
        "border-line bg-transparent px-3.5 py-3 font-extrabold text-fg",
        first && "border-t-0",
      )}
      aria-expanded={expanded}
      onClick={onToggle}
    >
      {children}
    </button>
  );
}

export function Fixtures({ matches, res, follow, onOpen, openRound, roundLabel }: FixtureProps) {
  const rounds = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b);
  const firstOpen = openRound ?? rounds.find((r) => matches.some((m) => m.round === r && !m.res)) ?? rounds[0] ?? 0;
  const [open, setOpen] = useState<Set<number>>(new Set([firstOpen]));
  const toggle = (r: number) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(r)) n.delete(r);
      else n.add(r);
      return n;
    });
  return (
    <div>
      {rounds.map((r) => {
        const ms = matches.filter((m) => m.round === r);
        const played = ms.filter((m) => m.res).length;
        const isOpen = open.has(r);
        return (
          <Fragment key={r}>
            <AccordionHeader expanded={isOpen} onToggle={() => toggle(r)} first={r === rounds[0]}>
              <span>{roundLabel ? roundLabel(r) : `Round ${r + 1}`}</span>
              <span className="flex items-center gap-2 text-body-sm font-semibold text-muted">
                {played === ms.length ? "Complete" : `${played} of ${ms.length} played`}
                <Icon name="down" size={18} />
              </span>
            </AccordionHeader>
            {isOpen
              ? ms.map((m) => {
                  const rr = res.get(m.id)!;
                  const a = sideName(rr.a);
                  const b = sideName(rr.b);
                  const mine = follow && (a === follow || b === follow);
                  const live = m.live && !m.res;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={cn(
                        "grid min-h-14 w-full grid-cols-[minmax(0,1fr)_96px_minmax(0,1fr)] items-center",
                        "gap-2.5 border-0 border-t border-line bg-transparent px-3.5 text-left text-fg",
                        "hover:bg-surface-2 disabled:cursor-default disabled:hover:bg-transparent",
                        "mobile:grid-cols-[minmax(0,1fr)_76px_minmax(0,1fr)] mobile:gap-1.5 mobile:px-2",
                        mine && "shadow-[inset_3px_0_0_var(--color-fg)]",
                      )}
                      disabled={!rr.ready}
                      onClick={() => onOpen(m)}
                      aria-label={m.res ? `${a} ${m.res.a ?? ""}–${m.res.b ?? ""} ${b}` : `${a} against ${b}`}
                    >
                      <span
                        className={cn(
                          "truncate text-right font-semibold",
                          m.res?.w === "a" && "font-extrabold",
                          m.res?.w === "b" && "font-medium text-muted",
                        )}
                      >
                        {a}
                      </span>
                      <span
                        className={cn(
                          "flex h-[34px] items-center justify-center gap-1 rounded-[9px] bg-surface-2",
                          "text-body-lg font-extrabold tabular-nums",
                          live && "bg-info-soft text-info",
                        )}
                      >
                        {m.res ? (
                          <>
                            {m.res.a ?? "–"}
                            <span className="text-muted">:</span>
                            {m.res.b ?? "–"}
                          </>
                        ) : m.live ? (
                          <>
                            {m.live.a}
                            <span>:</span>
                            {m.live.b}
                          </>
                        ) : (
                          <span className="text-xs text-muted">{rr.ready ? "Enter" : "vs"}</span>
                        )}
                      </span>
                      <span
                        className={cn(
                          "truncate font-semibold",
                          m.res?.w === "b" && "font-extrabold",
                          m.res?.w === "a" && "font-medium text-muted",
                        )}
                      >
                        {b}
                      </span>
                    </button>
                  );
                })
              : null}
          </Fragment>
        );
      })}
    </div>
  );
}
