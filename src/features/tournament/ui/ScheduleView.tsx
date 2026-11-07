import { useMemo, useState } from "react";
import { buildSchedule } from "../model/core.ts";
import type { ScheduleConfig, Tournament } from "../model/types.ts";
import { MatchCard } from "./MatchCard";
import type { ViewProps } from "./LeagueView";
import { Button, Chip, display, Field, Input, Note, Page, Panel, Tag } from "./kit";
import { cn } from "./cn";
import { matchLabelCls } from "./matchStyles";

interface ScheduleViewProps extends ViewProps {
  onSchedule: (s: ScheduleConfig) => void;
}

export function ScheduleView({ t, res, follow, readOnly, nextId, onOpen, onSchedule }: ScheduleViewProps) {
  const [filter, setFilter] = useState<string>("all");
  const rows = useMemo(() => (t.schedule.enabled ? buildSchedule(t) : []), [t]);
  const byId = useMemo(() => new Map(t.matches.map((m) => [m.id, m])), [t.matches]);

  if (!t.schedule.enabled) {
    return <SchedulePrompt t={t} readOnly={readOnly} onSchedule={onSchedule} />;
  }

  const pitches = t.schedule.pitches;
  const keep = (id: string | null, pitch: number): boolean => {
    if (!id) return false;
    if (filter === "all") return true;
    if (filter.startsWith("p")) return pitch === parseInt(filter.slice(1), 10) - 1;
    const r = res.get(id);
    const m = byId.get(id);
    if (!r || !m) return false;
    const names = [r.a, r.b].map((s) => (s.k === "team" ? s.name : ""));
    if (names.includes(filter)) return true;
    // matches the followed team could still reach
    return false;
  };
  const filters: Array<[string, string]> = [
    ["all", "All matches"],
    ...Array.from({ length: pitches }, (_, i): [string, string] => [`p${i + 1}`, `Pitch ${i + 1}`]),
  ];
  if (follow) filters.push([follow, `★ ${follow}`]);
  const slots = rows
    .map((s) => ({ ...s, shown: s.cells.map((id, i) => (keep(id, i) ? id : null)) }))
    .filter((s) => s.shown.some(Boolean));
  const nowIdx = rows.findIndex((s) => s.cells.some((id) => id && !byId.get(id)?.res && res.get(id)?.ready));
  const end = rows.length
    ? (() => {
        const [h, mm] = t.schedule.start.split(":").map(Number);
        const total = (h ?? 0) * 60 + (mm ?? 0) + rows.length * t.schedule.slotMin;
        return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
      })()
    : "";

  return (
    <Page className="flex-col flex-nowrap items-stretch">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter schedule">
        {filters.map(([k, label]) => (
          <Chip key={k} large on={filter === k} aria-pressed={filter === k} onClick={() => setFilter(k)}>
            {label}
          </Chip>
        ))}
        <span className="ml-auto self-center text-body-sm text-muted">
          {pitches} pitch{pitches === 1 ? "" : "es"} · {t.schedule.start}–{end} · {t.schedule.slotMin} min slots
        </span>
      </div>
      {slots.length === 0 ? (
        <Note>
          {filter === "all"
            ? "Nothing scheduled yet."
            : "No matches for this filter yet — they appear once the bracket fills in."}
        </Note>
      ) : null}
      <div>
        {slots.map((s) => {
          const idx = rows.indexOf(rows.find((r) => r.time === s.time && r.round === s.round)!);
          const now = idx === nowIdx;
          return (
            <section
              key={`${s.time}-${s.round}`}
              className={cn(
                "grid grid-cols-[84px_minmax(0,1fr)] gap-3.5 border-t border-line py-3.5",
                "mobile:grid-cols-1 mobile:gap-2",
                now && "border-t-[3px] border-info",
              )}
              aria-label={`${s.time} ${s.round}`}
            >
              <div>
                <div className={`${display} text-title-lg`}>{s.time}</div>
                <div className="text-xs font-semibold text-muted">{s.round}</div>
                {now ? (
                  <Tag tone="live" className="mt-1.5">
                    Up next
                  </Tag>
                ) : null}
              </div>
              <div
                className={cn("grid grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-2.5 mobile:grid-cols-1")}
                style={{ "--cols": pitches } as React.CSSProperties}
              >
                {s.shown.map((id, i) => {
                  const m = id ? byId.get(id) : null;
                  const r = id ? res.get(id) : null;
                  if (!m || !r)
                    return (
                      <Note key={i} className="flex items-center border-dashed bg-transparent text-muted">
                        {s.cells[i] ? "Hidden by filter" : "Pitch free"}
                      </Note>
                    );
                  return (
                    <div key={id}>
                      <div className={matchLabelCls}>
                        {m.label} · Pitch {i + 1} {m.live && !m.res ? <Tag tone="live">● Live</Tag> : null}
                      </div>
                      <MatchCard t={t} m={m} r={r} follow={follow} nextId={nextId} onOpen={onOpen} />
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </Page>
  );
}

interface SchedulePromptProps {
  t: Tournament;
  readOnly: boolean;
  onSchedule: (s: ScheduleConfig) => void;
}

function SchedulePrompt({ t, readOnly, onSchedule }: SchedulePromptProps) {
  const [s, setS] = useState<ScheduleConfig>({ ...t.schedule, enabled: true });
  if (readOnly)
    return (
      <Page>
        <Note>The organizer hasn’t set up a schedule yet.</Note>
      </Page>
    );
  return (
    <Page>
      <Panel as="section" className="max-w-[520px]">
        <h2 className={`${display} text-title-lg`}>Plan the day</h2>
        <span className="text-muted">
          Give every match a time and a pitch. Rounds are scheduled one after another and you can change this later.
        </span>
        <Field>
          Pitches / courts
          <Input
            type="number"
            min={1}
            max={8}
            value={s.pitches}
            onChange={(e) => setS({ ...s, pitches: Math.max(1, Math.min(8, parseInt(e.target.value, 10) || 1)) })}
          />
        </Field>
        <Field>
          First kick-off
          <Input type="time" value={s.start} onChange={(e) => setS({ ...s, start: e.target.value || "10:00" })} />
        </Field>
        <Field>
          Minutes per match slot
          <Input
            type="number"
            min={5}
            max={240}
            step={5}
            value={s.slotMin}
            onChange={(e) => setS({ ...s, slotMin: Math.max(5, parseInt(e.target.value, 10) || 45) })}
          />
        </Field>
        <Button variant="primary" size="lg" onClick={() => onSchedule(s)}>
          Create schedule
        </Button>
      </Panel>
    </Page>
  );
}
