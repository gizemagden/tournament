import { leagueComplete, standingsFor } from "../model/core.ts";
import type { Match, Resolved, Tournament } from "../model/types.ts";
import { Icon } from "./Icon";
import { Button, ColMain, PanelHeader, ColSide, display, Note, Page, Panel, panelHead, Tag } from "./kit";
import { MatchCard } from "./MatchCard";
import { Fixtures, StandingsTable } from "./Standings";
import { sideName } from "./matchVm";

export interface ViewProps {
  t: Tournament;
  res: Map<string, Resolved>;
  follow: string | null;
  readOnly: boolean;
  nextId: string | null;
  onOpen: (m: Match) => void;
  onChange: (t: Tournament) => void;
}

export function LeagueView({ t, res, follow, onOpen, tab }: ViewProps & { tab: "table" | "final" }) {
  const rows = standingsFor(t, "league");
  const complete = leagueComplete(t);
  const league = t.matches.filter((m) => m.section === "LEAGUE");
  const played = league.filter((m) => m.res).length;
  const pts = t.config.points;

  if (tab === "final" && t.config.topTwoFinal) {
    const fm = t.matches.find((m) => m.section === "FINAL")!;
    const fr = res.get(fm.id)!;
    const tied = rows.find((r) => r.tiedPts && r.rank <= 3 && r.rank >= 2);
    const tieNote = tied
      ? (() => {
          const eq = rows.filter((r) => r.pts === rows[2]?.pts && r.rank >= 2);
          if (eq.length < 2) return null;
          return `${eq.map((e) => e.name).join(" and ")} both have ${eq[0]!.pts} pts — separated by goal difference.`;
        })()
      : null;
    return (
      <Page>
        <ColMain as="section">
          <Panel flush>
            <PanelHeader>
              <h2 className={`${display} text-title`}>Final league table</h2>
              <Tag tone={complete ? "accent" : "neutral"}>
                {complete ? "Complete" : `${played} of ${league.length} played`}
              </Tag>
            </PanelHeader>
            <StandingsTable rows={rows} qualify={2} complete={complete} mode="gd" follow={follow} showForm />
            <div className="px-[18px] py-3 text-body-sm text-muted">
              Top 2 qualify for the final.{tieNote ? ` Tiebreaker applied. ${tieNote}` : ""}
            </div>
          </Panel>
        </ColMain>
        <ColSide aria-label="Final">
          <Panel>
            <div className={panelHead}>
              <span className={`${display} text-title`}>Final</span>
              <Tag tone="inverse">{fr.ready ? "Up next" : "Locked"}</Tag>
            </div>
            <MatchCard
              t={t}
              m={fm}
              r={fr}
              follow={follow}
              nextId={fr.ready ? fm.id : null}
              onOpen={fr.ready ? onOpen : undefined}
              tall
            />
            {!fr.ready ? <Note>The final unlocks when all {league.length} league matches are played.</Note> : null}
            <Note>
              <b>How the final works</b>
              <br />
              One match, no draws — a tie goes to penalties. League points don’t carry over.
            </Note>
            {fr.ready && !fm.res ? (
              <Button variant="primary" size="lg" onClick={() => onOpen(fm)}>
                Enter final score
              </Button>
            ) : null}
          </Panel>
        </ColSide>
      </Page>
    );
  }

  return (
    <Page>
      <ColMain as="section" aria-labelledby="st-h">
        <Panel flush>
          <PanelHeader>
            <h2 id="st-h" className={`${display} text-title`}>
              Standings
            </h2>
            <span className="text-body-sm text-muted">
              {played} of {league.length} played · Win {pts.w}, Draw {pts.d}, Loss {pts.l}
            </span>
          </PanelHeader>
          <StandingsTable
            rows={rows}
            qualify={t.config.topTwoFinal ? 2 : 0}
            complete={complete}
            mode="gd"
            follow={follow}
            showForm
          />
          <div className="px-[18px] py-3 text-xs text-muted">
            Ties are split by{" "}
            {t.config.tiebreakers
              .map(
                (x) =>
                  ({ gd: "goal difference", gf: "goals scored", h2h: "head-to-head", opp: "opponents’ points" })[x],
              )
              .join(" › ")}
            .{rows.some((r) => r.unresolved) ? " Some teams are still level on every rule." : ""}
          </div>
        </Panel>
      </ColMain>
      <ColSide aria-labelledby="fx-h">
        <Panel flush>
          <PanelHeader>
            <h2 id="fx-h" className={`${display} text-title`}>
              Fixtures
            </h2>
          </PanelHeader>
          <Fixtures t={t} matches={league} res={res} follow={follow} onOpen={onOpen} />
        </Panel>
        {t.config.topTwoFinal ? (
          <Note className="flex items-center gap-2">
            <Icon name="trophy" size={18} /> The top 2 play a final once the league is complete (
            {sideName(res.get("final")!.a)} v {sideName(res.get("final")!.b)}).
          </Note>
        ) : null}
      </ColSide>
    </Page>
  );
}
