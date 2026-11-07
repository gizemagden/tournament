import { matchRoundLabel, scheduleOrder, type Podium } from "../model/core.ts";
import type { Resolved, Tournament } from "../model/types.ts";
import { Icon } from "./Icon";
import { Button, display, Panel, Tag } from "./kit";
import { sideName } from "./matchVm";
import { championLine, podiumLabel } from "./summaries";

const CONFETTI: Array<[string, number, number, number, number, string, number, boolean?]> = [
  ["6%", 90, 10, 18, 20, "#C8F031", 0],
  ["14%", 200, 8, 14, -30, "#7DB4FF", 0],
  ["24%", 120, 12, 7, 10, "#F3F6F9", 0],
  ["33%", 250, 9, 16, 45, "#FFA060", 0],
  ["41%", 96, 8, 14, -15, "#C8F031", 0],
  ["52%", 160, 12, 7, 30, "#7DB4FF", 0],
  ["60%", 80, 7, 7, 0, "#FFA060", 0, true],
  ["70%", 210, 8, 14, 60, "#F3F6F9", 0],
  ["79%", 110, 10, 18, -40, "#C8F031", 0],
  ["88%", 240, 7, 7, 0, "#7DB4FF", 0, true],
  ["94%", 140, 12, 7, 15, "#FFA060", 0],
];

interface Props {
  t: Tournament;
  res: Map<string, Resolved>;
  podium: Podium;
  onShare: () => void;
  onRerun: () => void;
  onBracket: () => void;
  readOnly: boolean;
}

export function ChampionScreen({ t, res, podium, onShare, onRerun, onBracket, readOnly }: Props) {
  const champ = podium.first;
  const seed = t.teams.findIndex((x) => x.name === champ) + 1;
  const fm = podium.finalMatch;
  const fr = fm ? res.get(fm.id) : null;
  const finalLine = championLine(
    fm?.res && fr ? { winnerScore: fm.res.w === "a" ? `${fm.res.a}–${fm.res.b}` : `${fm.res.b}–${fm.res.a}` } : null,
    podium.second,
  );

  const path = scheduleOrder(t)
    .map((m) => ({ m, r: res.get(m.id)! }))
    .filter(
      ({ m, r }) =>
        r &&
        ((r.a.k === "team" && r.a.name === champ) || (r.b.k === "team" && r.b.name === champ)) &&
        (m.res || r.isBye) &&
        m.section !== "3RD" &&
        m.section !== "PLAYOFF",
    );
  const asLine = (m: (typeof path)[number]["m"], r: Resolved) => {
    if (r.isBye) return { text: "Bye", score: "", mu: "Top seed" };
    const champIsA = r.a.k === "team" && r.a.name === champ;
    const opp = sideName(champIsA ? r.b : r.a);
    const my = champIsA ? m.res!.a : m.res!.b;
    const their = champIsA ? m.res!.b : m.res!.a;
    const won = m.res!.w === (champIsA ? "a" : "b");
    const draw = m.res!.w === "d";
    return {
      text: `${draw ? "drew with" : won ? "beat" : "lost to"} ${opp}`,
      score: my === null ? "" : `${my}–${their}`,
      mu: "",
    };
  };
  const short = (tt: Tournament, m: (typeof path)[number]["m"]) => {
    const l = matchRoundLabel(tt, m);
    return l
      .replace("Round of ", "R")
      .replace("Quarter-finals", "QF")
      .replace("Semi-finals", "SF")
      .replace("Matchday ", "MD ")
      .replace("Round ", "R");
  };
  const shownPath = path.length > 8 ? path.slice(-8) : path;

  function download() {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 630;
    const g = c.getContext("2d");
    if (!g) return;
    g.fillStyle = "#0A0E13";
    g.fillRect(0, 0, 1200, 630);
    g.fillStyle = "#C8F031";
    g.fillRect(60, 60, 120, 8);
    g.fillStyle = "#A0ACBA";
    g.font = "700 28px Inter, sans-serif";
    g.fillText(`${t.name} · Champion`.toUpperCase(), 60, 120);
    g.fillStyle = "#F3F6F9";
    g.font = "800 120px 'Barlow Condensed', Inter, sans-serif";
    g.fillText(champ.toUpperCase(), 60, 300, 1080);
    g.fillStyle = "#A0ACBA";
    g.font = "600 32px Inter, sans-serif";
    if (podium.second) g.fillText(`2nd ${podium.second}`, 60, 400);
    if (podium.third) g.fillText(`3rd ${podium.third}`, 60, 450);
    const a = document.createElement("a");
    a.download = `${t.name.replace(/\W+/g, "-").toLowerCase()}-champion.png`;
    a.href = c.toDataURL("image/png");
    a.click();
  }

  return (
    <div className="relative flex-1 overflow-hidden">
      <div aria-hidden="true">
        {CONFETTI.map(([left, top, w, h, rot, color, , round], i) => (
          <span
            key={i}
            className="pointer-events-none absolute"
            style={{
              left,
              top,
              width: w,
              height: h,
              background: color,
              transform: `rotate(${rot}deg)`,
              borderRadius: round ? 4 : 2,
            }}
          />
        ))}
      </div>
      <main className="relative mx-auto flex w-full max-w-[1280px] flex-wrap items-start gap-8 px-7 pt-12 pb-8">
        <section aria-labelledby="ch-h" className="flex min-w-0 flex-[999_1_520px] flex-col gap-[22px]">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex size-30 flex-none items-center justify-center rounded-full bg-[#C8F031] text-[#0A0E13]">
              <Icon name="trophy" size={64} stroke={1.8} />
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <Tag tone="accent" className="self-start">
                Champion
              </Tag>
              <h2 id="ch-h" className={`${display} text-[clamp(44px,8vw,88px)] [overflow-wrap:anywhere]`}>
                {champ}
              </h2>
              <span className="text-body-lg text-muted">
                {seed ? `Seed ${seed} · ` : ""}
                {finalLine}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="primary" size="lg" onClick={onShare}>
              <Icon name="share" />
              Share results
            </Button>
            <Button size="lg" onClick={download}>
              <Icon name="download" />
              Download image
            </Button>
            {!readOnly ? (
              <Button size="lg" onClick={onRerun}>
                Run it again with these teams
              </Button>
            ) : null}
            <Button size="lg" onClick={onBracket}>
              View {t.config.format === "swiss" || t.config.format === "roundrobin" ? "final table" : "full bracket"}
            </Button>
          </div>
          <Panel
            className="h-[260px] flex-row items-end gap-3.5"
            role="img"
            aria-label={podiumLabel(champ, podium.second, podium.third)}
          >
            <PodiumColumn name={podium.second ?? "–"} place="2" height={120} blockCls="bg-surface-3" />
            <PodiumColumn name={champ} place="1" height={170} blockCls="bg-[#C8F031] text-[#0A0E13]" trophy />
            <PodiumColumn
              name={podium.third ?? "–"}
              place="3"
              height={86}
              blockCls="bg-surface-2 shadow-[inset_0_0_0_1px_var(--color-line)]"
            />
          </Panel>
        </section>
        <Panel as="aside" aria-labelledby="path-h" className="min-w-70 flex-[1_1_340px]">
          <h3 id="path-h" className="text-base font-extrabold">
            Road to the title
          </h3>
          {shownPath.map(({ m, r }) => {
            const l = asLine(m, r);
            return (
              <div key={m.id} className="flex min-h-12 items-center gap-3 border-b border-line px-1">
                <Tag>{short(t, m)}</Tag>
                <span className="flex-1">{l.text}</span>
                {l.score ? <b>{l.score}</b> : <span className="text-xs text-muted">{l.mu}</span>}
              </div>
            );
          })}
          {t.config.format === "single" && podium.third ? (
            <span className="text-body-sm text-muted">3rd place: {podium.third}</span>
          ) : null}
        </Panel>
      </main>
    </div>
  );
}

/** One podium column. */
interface PodiumColumnProps {
  name: string;
  place: string;
  height: number;
  /** colours of the podium block */
  blockCls: string;
  trophy?: boolean;
}

function PodiumColumn({ name, place, height, blockCls, trophy }: PodiumColumnProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2 text-center">
      {trophy ? (
        <span className="flex text-accent-ink">
          <Icon name="trophy" size={22} stroke={2} />
        </span>
      ) : null}
      <b>{name}</b>
      <div
        className={`flex w-full items-start justify-center rounded-t-xl pt-2.5 font-display text-[34px] font-extrabold ${blockCls}`}
        style={{ height }}
      >
        {place}
      </div>
    </div>
  );
}
