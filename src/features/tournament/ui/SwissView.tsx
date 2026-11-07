import { useState } from "react";
import { computeStandings } from "../model/league.ts";
import { seedMap, standingsFor, swissComplete } from "../model/core.ts";
import type { Match } from "../model/types.ts";
import { Icon } from "./Icon";
import { StandingsTable } from "./Standings";
import { sideName } from "./matchVm";
import type { ViewProps } from "./LeagueView";
import { Chip, ColSide, PanelHeader, display, Note, Page, Panel, Tag } from "./kit";
import { cn } from "./cn";
import { cardCls, matchLabelCls, rowStyles, seedCls } from "./matchStyles";

export function SwissView({ t, res, follow, onOpen }: ViewProps) {
  const total = t.config.swissRounds;
  const generated = t.swissRound ?? 0;
  const [picked, setPicked] = useState<number | null>(null);
  const round = Math.min(picked ?? Math.max(0, generated - 1), Math.max(0, generated - 1));
  const matches = t.matches.filter((m) => m.section === "SWISS" && m.round === round);
  const rows = standingsFor(t, "swiss");
  const complete = swissComplete(t);
  const seeds = seedMap(t);

  // record each team had before this round
  const before = computeStandings({
    names: t.teams.map((x) => x.name),
    seeds,
    matches: t.matches.filter((m) => m.section === "SWISS" && m.round < round),
    points: t.config.points,
    tiebreakers: t.config.tiebreakers,
    byes: (t.byes ?? []).filter((b) => b.round < round).map((b) => b.name),
  });
  const rec = (name: string) => {
    const r = before.find((x) => x.name === name);
    return r ? `${r.w}–${r.l}${r.d ? `–${r.d}` : ""}` : "0–0";
  };
  const poolOf = (m: Match) => {
    const a = before.find((x) => x.name === (m.a.t === "team" ? m.a.name : ""));
    return a ? `${a.pts} pts` : "0 pts";
  };
  const pools = [...new Set(matches.map(poolOf))].sort((x, y) => parseInt(y) - parseInt(x));
  const bye = (t.byes ?? []).find((b) => b.round === round);
  const roundDone = matches.length > 0 && matches.every((m) => m.res);

  return (
    <>
      <div className="mx-auto w-full max-w-[1440px] px-6 pt-4">
        <div role="tablist" aria-label="Rounds" className="flex flex-wrap gap-2">
          {Array.from({ length: total }, (_, i) => {
            const exists = i < generated;
            const done = exists && t.matches.filter((m) => m.section === "SWISS" && m.round === i).every((m) => m.res);
            return (
              <Chip
                key={i}
                large
                role="tab"
                aria-selected={i === round}
                disabled={!exists}
                on={i === round}
                onClick={() => setPicked(i)}
              >
                {done ? <Icon name="check" size={14} stroke={3} /> : null}
                Round {i + 1}
                {i === total - 1 ? " · final" : ""}
              </Chip>
            );
          })}
        </div>
      </div>
      <Page>
        <Panel as="section" className="min-w-0 flex-[999_1_560px] mobile:basis-full" aria-labelledby="pr-h">
          <div>
            <h2 id="pr-h" className={`${display} text-title`}>
              Round {round + 1} pairings
            </h2>
            <span className="text-body-sm text-muted">
              {round === 0
                ? "Round 1 is paired by seed: top half v bottom half."
                : "Teams on similar points play each other. No rematches."}
            </span>
          </div>
          {pools.map((p) => (
            <div key={p} className="flex flex-col gap-2.5">
              <PoolHeading>{p} pool</PoolHeading>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
                {matches
                  .filter((m) => poolOf(m) === p)
                  .map((m) => {
                    const rr = res.get(m.id)!;
                    const rows2 = (["a", "b"] as const).map((s) => {
                      const side = s === "a" ? rr.a : rr.b;
                      const score = m.res ? (m.res.a === null ? "" : String(s === "a" ? m.res.a : m.res.b)) : "–";
                      const win = m.res?.w === s;
                      const lose = !!m.res && m.res.w !== s && m.res.w !== "d";
                      return {
                        name: sideName(side),
                        win,
                        lose,
                        score,
                        rec: rec(sideName(side)),
                        mine: follow === sideName(side),
                      };
                    });
                    return (
                      <div key={m.id}>
                        <div className={matchLabelCls}>
                          {m.label}
                          {m.res?.w === "d" ? <Tag>Draw</Tag> : null}
                          {m.live && !m.res ? <Tag tone="live">● Live</Tag> : null}
                        </div>
                        <button
                          type="button"
                          className={cn(
                            cardCls,
                            "hover:border-line-strong",
                            m.live && !m.res && "border-2 border-info",
                          )}
                          onClick={() => onOpen(m)}
                          aria-label={`${m.label}, ${rows2[0]!.name} against ${rows2[1]!.name}`}
                        >
                          {rows2.map((r2, i) => {
                            const st = rowStyles(r2.win ? "win" : r2.lose ? "lose" : "plain", { mine: r2.mine });
                            return (
                              <span key={i} className={cn(st.row, "h-10")}>
                                <span className={cn(seedCls, "w-11")}>{r2.rec}</span>
                                <span className={st.name}>{r2.name}</span>
                                {r2.win ? (
                                  <span className="flex flex-none text-accent-ink">
                                    <Icon name="check" size={14} stroke={3.5} />
                                  </span>
                                ) : null}
                                {r2.score !== "" ? (
                                  <span className={st.score}>
                                    {m.res || !m.live ? r2.score : String(i === 0 ? m.live.a : m.live.b)}
                                  </span>
                                ) : null}
                              </span>
                            );
                          })}
                        </button>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
          {bye ? (
            <Note>
              <b>Bye: {bye.name}</b> — sits out round {round + 1} and gets a win ({t.config.points.w} pts).
            </Note>
          ) : null}
          {roundDone && round === generated - 1 && generated < total ? (
            <Note tone="warn">
              Round {round + 1} is complete. Round {round + 2} has been paired.
            </Note>
          ) : null}
        </Panel>
        <ColSide aria-labelledby="sd-h">
          <Panel flush>
            <PanelHeader>
              <h2 id="sd-h" className={`${display} text-title`}>
                Standings
              </h2>
              <Tag tone={complete ? "accent" : "neutral"}>
                {complete ? "Final" : `After round ${Math.max(0, generated - (roundDone || generated === 0 ? 0 : 1))}`}
              </Tag>
            </PanelHeader>
            <StandingsTable rows={rows} mode="opp" follow={follow} />
            <div className="px-[18px] py-3 text-xs text-muted">
              Ties are split by opponents’ points › head-to-head › goal difference.
            </div>
          </Panel>
        </ColSide>
      </Page>
    </>
  );
}

/** "N pts pool" caption with a rule extending to the right. */
function PoolHeading({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 text-caption font-extrabold tracking-[.06em] uppercase",
        "text-muted after:h-px after:flex-1 after:bg-line after:content-['']",
      )}
    >
      {children}
    </div>
  );
}
