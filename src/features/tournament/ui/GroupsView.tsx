import { useState } from "react";
import {
  addPlayoff,
  buildKnockout,
  groupQualifiers,
  groupStageComplete,
  groupTies,
  knockoutDraw,
  setGroupOrder,
  shuffle,
  standingsFor,
} from "../model/core.ts";
import type { Tournament } from "../model/types.ts";
import { BracketView } from "./BracketView";
import { Icon } from "./Icon";
import type { ViewProps } from "./LeagueView";
import { AccordionHeader, Fixtures, Pos, StandingsTable } from "./Standings";
import { Button, ColMain, ColSide, display, eyebrow, Note, Option, Page, Panel, panelHead, Tag } from "./kit";
import { cn } from "./cn";
import { cardCls, matchLabelCls, rowStyles, seedCls } from "./matchStyles";

type Step = "groups" | "draw" | "bracket";

export function GroupsView({ t, res, follow, readOnly, nextId, onOpen, onChange }: ViewProps) {
  const complete = groupStageComplete(t);
  const built = !!t.knockoutBuilt;
  const ties = groupTies(t);
  const blocking = ties.filter((x) => x.blocking);
  const defaultStep: Step = built ? "bracket" : complete ? "draw" : "groups";
  const [picked, setPicked] = useState<Step | null>(null);
  const step = picked ?? defaultStep;
  const ids = Object.keys(t.groups ?? {});
  const [openFx, setOpenFx] = useState<string | null>(null);

  const steps: Array<{ id: Step; n: number; label: string; enabled: boolean }> = [
    { id: "groups", n: 1, label: "Group stage", enabled: true },
    { id: "draw", n: 2, label: "Knockout draw", enabled: complete || built },
    { id: "bracket", n: 3, label: "Bracket", enabled: built },
  ];
  const stageIdx = built ? 2 : complete ? 1 : 0;

  return (
    <>
      <nav aria-label="Stages" className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-3 px-6 py-3.5">
        {steps.map((s, i) => (
          <span key={s.id} className="contents">
            {i > 0 ? <span className="h-0.5 w-10 bg-line-strong" aria-hidden="true" /> : null}
            <button
              type="button"
              disabled={!s.enabled}
              aria-current={step === s.id ? "step" : undefined}
              onClick={() => setPicked(s.id)}
              className={cn(
                "flex min-h-11 items-center gap-2.5 border-0 bg-transparent p-0 font-bold",
                s.enabled ? "text-fg" : "text-muted",
              )}
            >
              <span
                className={cn(
                  "flex size-7 items-center justify-center rounded-[14px] text-xs font-extrabold",
                  "shadow-[inset_0_0_0_2px_var(--color-line-strong)]",
                  i < stageIdx && "bg-fg text-page shadow-none",
                  i === stageIdx && "bg-accent text-on-accent shadow-none",
                )}
              >
                {i < stageIdx ? <Icon name="check" size={14} stroke={3.5} /> : s.n}
              </span>
              {s.label}
            </button>
          </span>
        ))}
      </nav>

      {step === "groups" ? (
        <Page className="pt-2">
          <ColMain className="flex-[999_1_640px]">
            <div className={cn(panelHead, "flex-wrap")}>
              <span className={`${display} text-title`}>{complete ? "Final group tables" : "Group tables"}</span>
              <span className="flex gap-3.5 text-xs font-semibold text-muted">
                <span>
                  <Pos tone="q" className="size-5 text-micro">
                    Q
                  </Pos>{" "}
                  Qualified
                </span>
                <span>
                  <Pos tone="tie" className="size-5 text-micro">
                    ?
                  </Pos>{" "}
                  Tie to resolve
                </span>
                <span>
                  <Pos className="size-5 text-micro">–</Pos> Eliminated
                </span>
              </span>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(380px,1fr))] gap-4">
              {ids.map((g) => {
                const rows = standingsFor(t, { group: g });
                const ms = t.matches.filter((m) => m.section === "GROUP" && m.group === g);
                const fxMs = t.matches.filter(
                  (m) => (m.section === "GROUP" || m.section === "PLAYOFF") && m.group === g,
                );
                const done = ms.every((m) => m.res);
                const tied = rows.some((r) => r.unresolved);
                return (
                  <Panel as="section" flush key={g} aria-label={`Group ${g}`}>
                    <div className="flex items-center justify-between px-4 pt-3.5 pb-1.5">
                      <h3 className={`${display} text-title-sm`}>Group {g}</h3>
                      <Tag tone={tied && done ? "warn" : done ? "accent" : "neutral"}>
                        {tied && done
                          ? "Tie to resolve"
                          : done
                            ? "Complete"
                            : `${ms.filter((m) => m.res).length} of ${ms.length} played`}
                      </Tag>
                    </div>
                    <StandingsTable
                      rows={rows}
                      qualify={t.config.advance}
                      complete={done}
                      mode="gd"
                      follow={follow}
                      small
                    />
                    <AccordionHeader expanded={openFx === g} onToggle={() => setOpenFx(openFx === g ? null : g)}>
                      <span>Fixtures</span>
                      <Icon name="down" size={18} />
                    </AccordionHeader>
                    {openFx === g ? (
                      <Fixtures
                        t={t}
                        matches={fxMs}
                        res={res}
                        follow={follow}
                        onOpen={onOpen}
                        roundLabel={(r) => (r === 98 ? "Play-off" : `Matchday ${r + 1}`)}
                      />
                    ) : null}
                  </Panel>
                );
              })}
            </div>
          </ColMain>
          {complete && !built ? (
            <ColSide>
              <Panel>
                <div className={panelHead}>
                  <span className={`${display} text-2xl`}>Group stage complete</span>
                </div>
                <span className="text-muted">
                  {blocking.length
                    ? "Resolve the tied places, then generate the knockout draw."
                    : "All places are decided. Generate the knockout draw."}
                </span>
                <Button variant="primary" size="lg" onClick={() => setPicked("draw")}>
                  Go to knockout draw
                </Button>
              </Panel>
            </ColSide>
          ) : null}
        </Page>
      ) : null}

      {step === "draw" ? (
        <Page className="pt-2">
          <ColMain className="flex-[999_1_640px]">
            {blocking.map((tie) => (
              <TieResolver
                key={tie.group}
                t={t}
                group={tie.group}
                teams={tie.teams}
                readOnly={readOnly}
                onChange={onChange}
              />
            ))}
            <Panel>
              <div className={cn(panelHead, "flex-wrap")}>
                <span className={`${display} text-title`}>Knockout draw</span>
                <span className="text-body-sm font-semibold text-muted">
                  {groupQualifiers(t).length - blocking.length} of {groupQualifiers(t).length} decided
                </span>
              </div>
              <span className="text-muted">Group winners meet runners-up from another group.</span>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
                {knockoutDraw(t).map((p) => (
                  <div key={p.label}>
                    <div className={matchLabelCls}>{p.label}</div>
                    <div className={cardCls}>
                      {(
                        [
                          [p.ag, p.a],
                          [p.bg, p.b],
                        ] as const
                      ).map(([grp, name], k) => {
                        const st = rowStyles("plain");
                        return (
                          <span key={k} className={cn(st.row, "h-[38px]")}>
                            <span className={cn(seedCls, "w-6")}>{grp}</span>
                            <span className={cn(st.name, "font-bold")}>{name}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              {!readOnly ? (
                <>
                  <Button
                    variant="primary"
                    size="lg"
                    disabled={!complete || blocking.length > 0 || built}
                    onClick={() => {
                      onChange(buildKnockout(t));
                      setPicked("bracket");
                    }}
                  >
                    {built ? "Bracket generated" : "Generate knockout bracket"}
                  </Button>
                  {!complete ? (
                    <span className="text-body-sm text-muted">Finish every group match first.</span>
                  ) : blocking.length ? (
                    <span className="text-body-sm text-muted">Resolve the Group {blocking[0]!.group} tie first.</span>
                  ) : null}
                </>
              ) : null}
            </Panel>
          </ColMain>
        </Page>
      ) : null}

      {step === "bracket" && built ? (
        <BracketView t={t} res={res} follow={follow} nextId={nextId} onOpen={onOpen} />
      ) : null}
    </>
  );
}

interface TieResolverProps {
  t: Tournament;
  group: string;
  teams: string[];
  readOnly: boolean;
  onChange: (t: Tournament) => void;
}

function TieResolver({ t, group, teams, readOnly, onChange }: TieResolverProps) {
  const rows = standingsFor(t, { group }).filter((r) => teams.includes(r.name));
  const ms = t.matches.filter((m) => m.section === "GROUP" && m.group === group);
  const h2h = (name: string) => {
    let pts = 0;
    for (const m of ms) {
      if (!m.res || m.a.t !== "team" || m.b.t !== "team") continue;
      if (!teams.includes(m.a.name) || !teams.includes(m.b.name)) continue;
      if (m.a.name === name) pts += m.res.w === "a" ? 3 : m.res.w === "d" ? 1 : 0;
      if (m.b.name === name) pts += m.res.w === "b" ? 3 : m.res.w === "d" ? 1 : 0;
    }
    return pts;
  };
  const [choosing, setChoosing] = useState(false);
  const playoff = t.matches.find((m) => m.section === "PLAYOFF" && m.group === group);
  const cell = "px-2.5 py-2";
  return (
    <Panel as="section" className="border-warn" aria-labelledby={`tie-${group}`}>
      <div className={panelHead}>
        <span id={`tie-${group}`}>
          Group {group}: places {Math.min(...rows.map((r) => r.rank))}–{Math.max(...rows.map((r) => r.rank))} are tied
        </span>
        <Tag tone="warn">Tie</Tag>
      </div>
      <span className="text-muted">Every tiebreaker is level, so you decide who advances.</span>
      <div
        className="grid text-body-sm"
        style={{ gridTemplateColumns: `minmax(0,1.3fr) repeat(${rows.length}, minmax(0,1fr))` }}
      >
        <span className={cn(eyebrow, cell)}>Tiebreaker</span>
        {rows.map((r) => (
          <b key={r.name} className={cell}>
            {r.name}
          </b>
        ))}
        {(
          [
            ["1 · Points", (r: (typeof rows)[number]) => r.pts],
            ["2 · Goal difference", (r: (typeof rows)[number]) => r.gd],
            ["3 · Goals scored", (r: (typeof rows)[number]) => r.gf],
            ["4 · Head-to-head pts", (r: (typeof rows)[number]) => h2h(r.name)],
          ] as const
        ).map(([label, fn]) => (
          <span key={label} className="contents">
            <span className={cn(cell, "border-b border-line")}>{label}</span>
            {rows.map((r) => (
              <span key={r.name} className={cn(cell, "border-b border-line")}>
                {fn(r)}
              </span>
            ))}
          </span>
        ))}
      </div>
      {!readOnly ? (
        <div className="flex flex-wrap gap-2.5">
          {teams.length === 2 && !playoff ? (
            <Button onClick={() => onChange(addPlayoff(t, group, teams[0]!, teams[1]!))}>
              Play-off <Tag>+1 match</Tag>
            </Button>
          ) : null}
          {playoff ? (
            <Note className="flex-1">
              A play-off between {teams.join(" and ")} has been added — enter its score from Fixtures › Group {group}.
            </Note>
          ) : null}
          <Button onClick={() => onChange(setGroupOrder(t, group, shuffle(teams)))}>Draw lots</Button>
          <Button aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
            Choose
          </Button>
        </div>
      ) : null}
      {choosing ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Who goes through first">
          {teams.map((n) => (
            <Option
              key={n}
              className="w-auto"
              onClick={() => {
                onChange(setGroupOrder(t, group, [n, ...teams.filter((x) => x !== n)]));
                setChoosing(false);
              }}
            >
              <b>{n}</b> <span className="text-muted">goes first</span>
            </Option>
          ))}
        </div>
      ) : null}
    </Panel>
  );
}
