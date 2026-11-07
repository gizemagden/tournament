import { cn } from "./cn";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  applyResult,
  getPodium,
  matchRoundLabel,
  matchTime,
  nextToScore,
  progress,
  resolveAll,
  setLive,
} from "../model/core.ts";
import type { Match, Result, ScheduleConfig, Tournament } from "../model/types.ts";
import { BracketView } from "./BracketView";
import { ChampionScreen } from "./ChampionScreen";
import { EditConfirm } from "./EditConfirm";
import { GroupsView } from "./GroupsView";
import { Icon } from "./Icon";
import { LeagueView } from "./LeagueView";
import { ScheduleView } from "./ScheduleView";
import { ScoreDialog } from "./ScoreDialog";
import { SwissView } from "./SwissView";
import { FORMAT_LABEL } from "./labels";
import { tournamentMeta, viewTabs, type Tab } from "./summaries";
import { Button, Dialog, display, IconButton, Note, Seg, SegButton, Spacer, Tag, Topbar } from "./kit";
import { cardCls, rowStyles } from "./matchStyles";
import { sideName } from "./matchVm";

interface Props {
  t: Tournament;
  readOnly: boolean;
  onBack: () => void;
  onUpdate: (t: Tournament) => void;
  onShare: () => void;
  shareCopied: boolean;
  onRerun: () => void;
  themeToggle: React.ReactNode;
}

export function TournamentPage({ t, readOnly, onBack, onUpdate, onShare, shareCopied, onRerun, themeToggle }: Props) {
  const res = useMemo(() => resolveAll(t), [t]);
  const podium = useMemo(() => getPodium(t), [t]);
  const champion = podium?.first ?? null;
  const prog = useMemo(() => progress(t), [t]);
  const next = useMemo(() => nextToScore(t), [t]);
  const [tab, setTab] = useState<Tab>("main");
  const [focus, setFocus] = useState<"all" | "W" | "L">("all");
  const [dismissed, setDismissed] = useState<string | null>(null);
  const showChamp = !!champion && dismissed !== champion;
  const setShowChamp = (v: boolean) => setDismissed(v ? null : champion);
  const [scoring, setScoring] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ mid: string; res: Result; out: ReturnType<typeof applyResult> } | null>(null);
  const [undo, setUndo] = useState<{ prev: Tournament; text: string } | null>(null);
  const undoTimer = useRef<number | undefined>(undefined);
  const [follow, setFollowState] = useState<string | null>(() => {
    try {
      return localStorage.getItem(`follow:${t.id}`) || null;
    } catch {
      return null;
    }
  });
  const setFollow = (n: string | null) => {
    setFollowState(n);
    try {
      if (n) localStorage.setItem(`follow:${t.id}`, n);
      else localStorage.removeItem(`follow:${t.id}`);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => () => window.clearTimeout(undoTimer.current), []);

  const f = t.config.format;
  const nextId = !readOnly && next ? next.id : null;
  const hasFinal = (f === "roundrobin" || f === "swiss") && t.config.topTwoFinal;
  const teamNames = t.teams.map((x) => x.name);

  function openMatch(m: Match) {
    const r = res.get(m.id);
    if (!r || r.isBye) return;
    if (readOnly) setDetail(m.id);
    else if (r.ready) setScoring(m.id);
  }

  function commit(out: ReturnType<typeof applyResult>, text: string | null) {
    const prev = t;
    onUpdate(out.tournament);
    window.clearTimeout(undoTimer.current);
    if (text) {
      setUndo({ prev, text });
      undoTimer.current = window.setTimeout(() => setUndo(null), 10000);
    }
  }

  function save(m: Match, r: Result) {
    const out = applyResult(t, m.id, r);
    setScoring(null);
    if (m.res) {
      const winnerChanged = m.res.w !== r.w;
      if (winnerChanged || out.reset.length > 0) {
        setEdit({ mid: m.id, res: r, out });
        return;
      }
      commit(out, `${m.label} result updated`);
      return;
    }
    commit(out, null);
  }

  const scoringMatch = scoring ? t.matches.find((m) => m.id === scoring) : null;
  const detailMatch = detail ? t.matches.find((m) => m.id === detail) : null;
  const editMatch = edit ? t.matches.find((m) => m.id === edit.mid) : null;

  const tabs = viewTabs(t);
  const meta = tournamentMeta(t, !!champion, prog);

  const viewProps = { t, res, follow, readOnly, nextId, onOpen: openMatch, onChange: onUpdate };
  const liveCount = t.matches.filter((m) => m.live && !m.res).length;

  const body = (() => {
    if (champion && showChamp && podium && tab === "main") {
      return (
        <ChampionScreen
          t={t}
          res={res}
          podium={podium}
          readOnly={readOnly}
          onShare={onShare}
          onRerun={onRerun}
          onBracket={() => setShowChamp(false)}
        />
      );
    }
    if (tab === "schedule") {
      return <ScheduleView {...viewProps} onSchedule={(s: ScheduleConfig) => onUpdate({ ...t, schedule: s })} />;
    }
    if (f === "single" || f === "double") {
      return (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-3.5 border-b border-line bg-surface px-6 py-3">
            {f === "double" ? (
              <Seg role="tablist" aria-label="Bracket section">
                {(
                  [
                    ["all", "All"],
                    ["W", "Winners"],
                    ["L", "Losers"],
                  ] as const
                ).map(([k, l]) => (
                  <SegButton
                    key={k}
                    role="tab"
                    aria-selected={focus === k}
                    on={focus === k}
                    onClick={() => setFocus(k)}
                  >
                    {l}
                  </SegButton>
                ))}
              </Seg>
            ) : null}
            <span className="flex items-center gap-3.5 text-xs font-semibold text-muted mobile:hidden">
              <span>
                <span className="mr-1.5 inline-block h-2.5 w-3.5 rounded-[3px] bg-accent" />
                Winner
              </span>
              {f === "double" ? (
                <span>
                  <Tag tone="warn" className="mr-1">
                    ↓ LB
                  </Tag>
                  Drops to losers bracket
                </span>
              ) : null}
              {f === "double" ? (
                <span>
                  <Tag className="mr-1">Out</Tag>Second loss — eliminated
                </span>
              ) : null}
              <span>
                <Tag tone="live" className="mr-1">
                  ● Live
                </Tag>
                {liveCount ? `${liveCount} in progress` : "In progress"}
              </span>
            </span>
          </div>
          <BracketView t={t} res={res} follow={follow} nextId={nextId} onOpen={openMatch} focus={focus} />
        </div>
      );
    }
    if (f === "roundrobin") return <LeagueView {...viewProps} tab={tab === "final" ? "final" : "table"} />;
    if (f === "swiss")
      return tab === "final" && hasFinal ? <LeagueView {...viewProps} tab="final" /> : <SwissView {...viewProps} />;
    return <GroupsView {...viewProps} />;
  })();

  return (
    <>
      {readOnly ? (
        <div
          className={cn(
            "flex flex-wrap items-center gap-2.5 bg-fg px-6 py-2 text-body-sm font-semibold",
            "text-page mobile:px-4",
          )}
          role="status"
        >
          <Icon name="info" size={16} />
          <span className="min-w-55 flex-1">
            View only — you’re looking at a shared link. It shows the results as of when it was shared.
          </span>
          <label className="flex items-center gap-2 font-bold">
            Follow a team
            <select
              value={follow ?? ""}
              onChange={(e) => setFollow(e.target.value || null)}
              className="min-h-9 rounded-lg border-0 bg-surface px-2 font-semibold text-fg"
            >
              <option value="">None</option>
              {teamNames.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}
      <Topbar>
        <IconButton aria-label="Back to tournaments" onClick={onBack}>
          <Icon name="back" size={20} stroke={2.2} />
        </IconButton>
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className={`${display} text-title-lg [overflow-wrap:anywhere]`}>{t.name}</h1>
            <Tag>{FORMAT_LABEL[f]}</Tag>
            {champion ? (
              <Tag tone="accent">Complete</Tag>
            ) : liveCount ? (
              <Tag tone="live">● {liveCount} live</Tag>
            ) : null}
          </div>
          <span className="text-xs text-muted">{meta}</span>
        </div>
        <Spacer />
        <Seg role="tablist" aria-label="View">
          {tabs.map((x) => (
            <SegButton
              key={x.id}
              role="tab"
              aria-selected={tab === x.id}
              on={tab === x.id}
              onClick={() => {
                setTab(x.id);
                if (x.id === "main" && champion) setShowChamp(false);
              }}
            >
              {x.label}
            </SegButton>
          ))}
        </Seg>
        {!readOnly && next && !champion ? (
          <Button variant="primary" onClick={() => setScoring(next.id)}>
            Enter next score
          </Button>
        ) : null}
        <Button onClick={onShare}>
          <Icon name="share" size={16} />
          {shareCopied ? "Link copied" : "Share link"}
        </Button>
        {themeToggle}
      </Topbar>
      {body}

      {scoringMatch && res.get(scoringMatch.id) ? (
        <ScoreDialog
          t={t}
          m={scoringMatch}
          r={res.get(scoringMatch.id)!}
          timeLabel={(() => {
            const tm = matchTime(t, scoringMatch.id);
            return tm ? `${tm.time} · Pitch ${tm.pitch}` : null;
          })()}
          onSave={(r) => save(scoringMatch, r)}
          onLive={(live) => {
            onUpdate(setLive(t, scoringMatch.id, live));
            setScoring(null);
          }}
          onClose={() => setScoring(null)}
        />
      ) : null}
      {edit && editMatch ? (
        <EditConfirm
          t={t}
          m={editMatch}
          r={res.get(editMatch.id)!}
          next={edit.res}
          reset={edit.out.reset}
          resolvedBefore={res}
          onCancel={() => setEdit(null)}
          onConfirm={() => {
            commit(
              edit.out,
              `${editMatch.label} changed${edit.out.reset.length ? ` · ${edit.out.reset.length} reset` : ""}`,
            );
            setEdit(null);
          }}
        />
      ) : null}
      {detailMatch && res.get(detailMatch.id) ? (
        <MatchDetail t={t} m={detailMatch} onClose={() => setDetail(null)} res={res} />
      ) : null}
      {undo ? (
        <div
          className={cn(
            "fixed bottom-5 left-1/2 z-80 flex max-w-[calc(100vw-24px)] -translate-x-1/2",
            "items-center gap-3 rounded-[14px] bg-fg py-2 pr-2 pl-4 font-semibold text-page",
            "shadow-pop",
          )}
          role="status"
        >
          <span>{undo.text}</span>
          <button
            type="button"
            className={cn("min-h-11 rounded-[10px] border-0 bg-accent px-3.5 font-extrabold text-on-accent")}
            onClick={() => {
              onUpdate(undo.prev);
              setUndo(null);
            }}
          >
            Undo
          </button>
        </div>
      ) : null}
    </>
  );
}

interface MatchDetailProps {
  t: Tournament;
  m: Match;
  res: ReturnType<typeof resolveAll>;
  onClose: () => void;
}

function MatchDetail({ t, m, res, onClose }: MatchDetailProps) {
  const r = res.get(m.id)!;
  const tm = matchTime(t, m.id);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <Dialog labelledBy="md-t" onClose={onClose}>
      <div className="flex items-start justify-between">
        <div>
          <h2 id="md-t" className={`${display} text-title-lg`}>
            {m.label}
          </h2>
          <span className="text-muted">
            {matchRoundLabel(t, m)}
            {tm ? ` · ${tm.time} · Pitch ${tm.pitch}` : ""}
          </span>
        </div>
        <IconButton aria-label="Close" onClick={onClose}>
          <Icon name="close" size={16} stroke={2.6} />
        </IconButton>
      </div>
      <div className={cardCls}>
        {(
          [
            ["a", r.a],
            ["b", r.b],
          ] as const
        ).map(([k, s]) => {
          const st = rowStyles(m.res?.w === k ? "win" : m.res && m.res.w !== k && m.res.w !== "d" ? "lose" : "plain", {
            tall: true,
          });
          return (
            <span key={k} className={st.row}>
              <span className={st.name}>{sideName(s)}</span>
              <span className={st.score}>
                {m.res ? ((k === "a" ? m.res.a : m.res.b) ?? "") : m.live ? (k === "a" ? m.live.a : m.live.b) : "–"}
              </span>
            </span>
          );
        })}
      </div>
      {m.res?.games ? (
        <Note>
          {m.res.games.map(([a, b], i) => (
            <div key={i} className="flex justify-between">
              <span className="text-muted">Game {i + 1}</span>
              <b>
                {a}–{b}
              </b>
            </div>
          ))}
        </Note>
      ) : null}
      {m.res?.how === "pens" ? (
        <Note>
          Decided on penalties {m.res.pa}–{m.res.pb}
        </Note>
      ) : null}
      {!m.res ? (
        <Note>
          {m.live
            ? "Live — score shown is the latest update."
            : r.ready
              ? "Not played yet."
              : "Waiting for earlier matches."}
        </Note>
      ) : null}
      <span className="text-xs text-muted">Score entry is hidden in view-only mode.</span>
    </Dialog>
  );
}
