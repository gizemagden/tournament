import { useEffect, useMemo, useRef, useState } from "react";
import { allowsDraw, matchRoundLabel, standingsFor } from "../model/core.ts";
import { winsNeeded } from "../model/elim.ts";
import type { Match, Resolved, Result, Tournament } from "../model/types.ts";
import { Icon } from "./Icon";
import {
  Button,
  Dialog,
  DialogActions,
  display,
  eyebrow,
  IconButton,
  Note,
  Option,
  Seg,
  SegButton,
  StepperShell,
  stepValue,
  SwitchTrack,
  Tag,
} from "./kit";
import { cn } from "./cn";
import { sideName } from "./matchVm";
import { scoreSaveLabel } from "./summaries";

interface Props {
  t: Tournament;
  m: Match;
  r: Resolved;
  timeLabel: string | null;
  onSave: (res: Result) => void;
  onLive: (live: { a: number; b: number; games?: Array<[number, number]> } | null) => void;
  onClose: () => void;
}

interface StepperProps {
  value: number;
  onChange: (n: number) => void;
  label: string;
}

function Stepper({ value, onChange, label }: StepperProps) {
  return (
    <StepperShell
      label={label}
      minusLabel={`${label} minus one`}
      plusLabel={`${label} plus one`}
      onMinus={() => onChange(Math.max(0, value - 1))}
      onPlus={() => onChange(Math.min(99, value + 1))}
      icons={{ minus: <Icon name="minus" size={16} stroke={2.6} />, plus: <Icon name="plus" size={16} stroke={2.6} /> }}
    >
      <input
        className={cn(stepValue, "w-[52px] border-0 bg-transparent p-0 text-inherit")}
        inputMode="numeric"
        aria-label={`${label} score`}
        value={value}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
          onChange(Number.isNaN(n) ? 0 : Math.min(99, n));
        }}
      />
    </StepperShell>
  );
}

/** One team's line in the score entry: name, seed and a stepper. */
interface ScoreLineProps {
  name: string;
  seed: string;
  win: boolean;
  children: React.ReactNode;
}

function ScoreLine({ name, seed, win, children }: ScoreLineProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border-2",
        "border-line bg-surface-2 px-3 py-2.5",
        win && "border-accent bg-accent-soft",
      )}
    >
      <span className="flex min-w-0 flex-col">
        <b className="truncate">{name}</b>
        {seed ? <span className="text-xs text-muted">{seed}</span> : null}
      </span>
      {children}
    </div>
  );
}

export function ScoreDialog({ t, m, r, timeLabel, onSave, onLive, onClose }: Props) {
  const aName = sideName(r.a);
  const bName = sideName(r.b);
  const aSeed = r.a.k === "team" && r.a.seed ? `Seed ${r.a.seed}` : "";
  const bSeed = r.b.k === "team" && r.b.seed ? `Seed ${r.b.seed}` : "";
  const isSwiss = m.section === "SWISS";
  const draws = allowsDraw(m);
  const isSeries = m.bestOf > 1 && !draws;
  const need = winsNeeded(m.bestOf);

  const initial = m.res ?? null;
  const [a, setA] = useState(initial?.a ?? m.live?.a ?? 0);
  const [b, setB] = useState(initial?.b ?? m.live?.b ?? 0);
  const [how, setHow] = useState<Result["how"]>(initial?.how ?? (t.config.ties === "pick" ? "pick" : t.config.ties));
  const [tieWinner, setTieWinner] = useState<"a" | "b" | null>(
    initial && initial.a === initial.b && initial.w !== "d" ? initial.w : null,
  );
  const [pa, setPa] = useState(initial?.pa ?? 0);
  const [pb, setPb] = useState(initial?.pb ?? 0);
  const [games, setGames] = useState<Array<[number, number]>>(initial?.games ?? m.live?.games ?? []);
  const [swissOutcome, setSwissOutcome] = useState<"a" | "b" | "d" | null>(initial?.w ?? null);
  const [withScore, setWithScore] = useState(!!initial && initial.a !== null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("input,button")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const wins = useMemo(() => {
    let x = 0;
    let y = 0;
    for (const [ga, gb] of games) {
      if (ga > gb) x++;
      else y++;
    }
    return { x, y };
  }, [games]);

  const level = a === b;
  const where = [m.label, matchRoundLabel(t, m), timeLabel].filter(Boolean).join(" · ");

  const penaltyOk = how !== "pens" || (pa !== pb && tieWinner === (pa > pb ? "a" : "b"));
  const tieNeedsPick = !draws && !isSeries && level;
  const canSave = isSwiss
    ? swissOutcome !== null
    : isSeries
      ? wins.x >= need || wins.y >= need
      : tieNeedsPick
        ? tieWinner !== null && penaltyOk
        : true;

  // standings impact for league-like matches
  const impact = useMemo(() => {
    if (!draws || isSwiss) return null;
    const scope = m.section === "GROUP" ? { group: m.group! } : ("league" as const);
    const without = { ...t, matches: t.matches.map((x) => (x.id === m.id ? { ...x, res: null } : x)) };
    const w = level ? "d" : a > b ? "a" : "b";
    const withRes = { ...t, matches: t.matches.map((x) => (x.id === m.id ? { ...x, res: { a, b, w } as Result } : x)) };
    const before = standingsFor(without, scope);
    const after = standingsFor(withRes, scope);
    const names = [aName, bName];
    return names.map((n) => ({ n, b: before.find((x) => x.name === n), a: after.find((x) => x.name === n) }));
  }, [a, b, level, aName, bName, draws, isSwiss, m, t]);

  function save() {
    if (!canSave) return;
    if (isSwiss) {
      const w = swissOutcome!;
      onSave(withScore ? { a, b, w } : { a: null, b: null, w });
      return;
    }
    if (isSeries) {
      onSave({ a: wins.x, b: wins.y, w: wins.x >= need ? "a" : "b", games });
      return;
    }
    if (draws) {
      onSave({ a, b, w: level ? "d" : a > b ? "a" : "b" });
      return;
    }
    if (level) {
      onSave({ a, b, w: tieWinner!, how, pa: how === "pens" ? pa : undefined, pb: how === "pens" ? pb : undefined });
      return;
    }
    onSave({ a, b, w: a > b ? "a" : "b" });
  }

  function addGame() {
    if (a === b || wins.x >= need || wins.y >= need) return;
    const next: Array<[number, number]> = [...games, [a, b]];
    setGames(next);
    setA(0);
    setB(0);
  }

  const saveLabel = scoreSaveLabel({
    kind: isSwiss ? "swiss" : isSeries ? "series" : draws ? "draw-allowed" : "knockout",
    aName,
    bName,
    series: { a: wins.x, b: wins.y, need },
    score: { a, b, tieWinner },
  });

  const winnerA = !level && a > b;
  const winnerB = !level && b > a;
  const title = isSwiss ? "Quick result, score optional" : "Enter score";
  const gameNo = games.length + 1;

  return (
    <Dialog labelledBy="sd-t" onClose={onClose} wide ref={ref}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="sd-t" className={`${display} text-title-lg`}>
            {title}
          </h2>
          <div className="mt-1 text-body-sm text-muted">{where}</div>
        </div>
        <IconButton aria-label="Close" onClick={onClose}>
          <Icon name="close" size={16} stroke={2.6} />
        </IconButton>
      </div>

      {isSwiss ? (
        <>
          <div role="radiogroup" aria-label="Result" className="flex flex-col gap-2">
            {(
              [
                ["a", `${aName} win`, `+${t.config.points.w}`],
                ["d", "Draw", `+${t.config.points.d} each`],
                ["b", `${bName} win`, `+${t.config.points.w}`],
              ] as const
            ).map(([k, label, pts]) => (
              <Option
                key={k}
                win
                role="radio"
                aria-checked={swissOutcome === k}
                on={swissOutcome === k}
                onClick={() => setSwissOutcome(k)}
              >
                <b>{label}</b>
                <Tag tone="accent">{pts}</Tag>
              </Option>
            ))}
          </div>
          <button
            type="button"
            className={cn(
              "flex min-h-12 w-full items-center justify-between gap-2.5 border-0",
              "bg-transparent p-0 text-left text-fg",
            )}
            role="switch"
            aria-checked={withScore}
            onClick={() => setWithScore(!withScore)}
          >
            <span className="font-bold">Add score (optional)</span>
            <SwitchTrack on={withScore} />
          </button>
          {withScore ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Stepper value={a} onChange={setA} label={aName} />
              <Stepper value={b} onChange={setB} label={bName} />
            </div>
          ) : null}
          <Note>
            Once every table reports, the standings update
            {(t.swissRound ?? 0) >= t.config.swissRounds
              ? " and the tournament ends — no new pairings after the last round"
              : " and the next round is paired automatically"}
            .
          </Note>
        </>
      ) : (
        <>
          {isSeries && games.length > 0 ? (
            <Note className="flex flex-col gap-1.5">
              <b>
                {aName} {wins.x}–{wins.y} {bName}
              </b>
              {games.map(([ga, gb], i) => (
                <div key={i} className="flex justify-between">
                  <span className="text-muted">Game {i + 1}</span>
                  <b>
                    {ga}–{gb}
                  </b>
                </div>
              ))}
              <Button className="min-h-10" onClick={() => setGames(games.slice(0, -1))}>
                <Icon name="undo" size={16} />
                Undo last game
              </Button>
            </Note>
          ) : null}
          {isSeries ? (
            <div className={eyebrow}>
              Game {Math.min(gameNo, m.bestOf)} · first to {need} wins
            </div>
          ) : null}
          {!(isSeries && (wins.x >= need || wins.y >= need)) ? (
            <div className="flex flex-col gap-2.5">
              <ScoreLine name={aName} seed={aSeed} win={winnerA}>
                <Stepper value={a} onChange={setA} label={aName} />
              </ScoreLine>
              <ScoreLine name={bName} seed={bSeed} win={winnerB}>
                <Stepper value={b} onChange={setB} label={bName} />
              </ScoreLine>
            </div>
          ) : null}
          {isSeries && !(wins.x >= need || wins.y >= need) ? (
            <Button disabled={a === b} onClick={addGame}>
              {a === b ? "A game needs a winner" : `Add game ${gameNo}`}
            </Button>
          ) : null}
          {tieNeedsPick ? (
            <Note tone="warn" className="flex flex-col gap-2.5">
              <b>Level — a knockout needs a winner</b>
              <Seg full role="radiogroup" aria-label="How was it decided">
                {(
                  [
                    ["pens", "Penalties"],
                    ["et", "Extra time"],
                    ["pick", "Pick"],
                  ] as const
                ).map(([k, l]) => (
                  <SegButton
                    key={k}
                    role="radio"
                    aria-checked={how === k}
                    on={how === k}
                    onClick={() => {
                      setHow(k);
                      setTieWinner(null);
                    }}
                  >
                    {l}
                  </SegButton>
                ))}
              </Seg>
              {how === "pens" ? (
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <Stepper
                    value={pa}
                    onChange={(n) => {
                      setPa(n);
                      if (n !== pb) setTieWinner(n > pb ? "a" : "b");
                    }}
                    label={`${aName} penalties`}
                  />
                  <Stepper
                    value={pb}
                    onChange={(n) => {
                      setPb(n);
                      if (n !== pa) setTieWinner(pa > n ? "a" : "b");
                    }}
                    label={`${bName} penalties`}
                  />
                </div>
              ) : (
                <div className="flex gap-2" role="radiogroup" aria-label="Winner">
                  {(
                    [
                      ["a", aName],
                      ["b", bName],
                    ] as const
                  ).map(([k, n]) => (
                    <Option
                      key={k}
                      win
                      role="radio"
                      aria-checked={tieWinner === k}
                      on={tieWinner === k}
                      onClick={() => setTieWinner(k)}
                    >
                      <b>
                        {n}
                        {how === "et" ? " (ET)" : ""}
                      </b>
                    </Option>
                  ))}
                </div>
              )}
            </Note>
          ) : null}
          {impact ? (
            <Note>
              <div className={cn(eyebrow, "mb-1.5")}>Table after this result</div>
              {impact.map(({ n, b: bb, a: aa }) => (
                <div key={n} className="flex justify-between gap-2">
                  <span>
                    {aa?.rank} · {n}
                  </span>
                  <span className="text-muted">
                    {aa?.pts} pt{aa?.pts === 1 ? "" : "s"}{" "}
                    <b className="text-accent-ink">(+{(aa?.pts ?? 0) - (bb?.pts ?? 0)})</b>
                  </span>
                </div>
              ))}
            </Note>
          ) : null}
        </>
      )}

      <DialogActions>
        {!isSwiss && !m.res && r.ready ? (
          <Button
            onClick={() => {
              onLive(isSeries ? { a: wins.x, b: wins.y, games } : { a, b });
            }}
          >
            Save as live
          </Button>
        ) : null}
        <Button variant="primary" disabled={!canSave} onClick={save}>
          {saveLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
