import { checkGroups, countMatches, groupSizes, knockoutSize } from "../../model/core.ts";
import { nextPow2 } from "../../model/elim.ts";
import type { Format, TournamentConfig } from "../../model/types.ts";
import { groupIds } from "../../model/core.ts";
import { cn } from "../cn";
import { eyebrow, Panel, panelHead, Stat, Tag } from "../kit";

interface Props {
  format: Format;
  n: number;
  config: TournamentConfig;
}

interface Col {
  name: string;
  bars: Array<"m" | "bye" | "ac" | "or" | "dash">;
}

function bracketCols(n: number, third: boolean): Col[] {
  const size = nextPow2(Math.max(2, n));
  const byes = size - n;
  const cols: Col[] = [];
  let count = size / 2;
  let r = 0;
  while (count >= 1) {
    const name = count === 1 ? "Final" : count === 2 ? "SF" : count === 4 ? "QF" : `R${count * 2}`;
    cols.push({
      name,
      bars: Array.from({ length: count }, (_, i) =>
        r === 0 && i < byes / 2 ? "bye" : count === 1 ? "ac" : "m",
      ) as Col["bars"],
    });
    if (r === 0) {
      // real bye matches: first `byes` slots are byes in seeding order; show them as dashed
      cols[0]!.bars = Array.from({ length: count }, (_, i) => (i < byes ? "bye" : "m")) as Col["bars"];
    }
    count /= 2;
    r++;
  }
  if (third && size >= 4) cols[cols.length - 1]!.bars.push("dash");
  return cols;
}

function previewSummary(format: Format, n: number, config: TournamentConfig) {
  const c = countMatches(n, config);
  let per = "";
  if (format === "double") per = "2+ / team";
  else if (format === "single") per = "1+ / team";
  else if (format === "roundrobin")
    per = `${config.homeAway ? (n - 1) * 2 : n - 1}${config.topTwoFinal ? "+1" : ""} / team`;
  else if (format === "swiss") per = `${config.swissRounds}${config.topTwoFinal ? "+1" : ""} / team`;
  else per = "";
  return { c, per };
}

export function Preview({ format, n, config }: Props) {
  const { c, per } = previewSummary(format, n, config);
  let body: React.ReactNode = null;
  let label = "";

  if (format === "single") {
    const cols = bracketCols(n, config.thirdPlace);
    label = `${c.rounds} rounds, ${c.min} matches, ${c.byes} byes`;
    body = <Cols cols={cols} />;
  } else if (format === "double") {
    const size = nextPow2(Math.max(4, n));
    const k = Math.log2(size);
    const w: Col[] = [];
    for (let r = 0; r < k; r++) {
      const count = size / 2 ** (r + 1);
      w.push({
        name: count === 1 ? "W Final" : count === 2 ? "SF" : count === 4 ? "QF" : `R${count * 2}`,
        bars: Array.from({ length: count }, () => "m"),
      });
    }
    const l: Col[] = [];
    for (let lr = 1; lr <= 2 * (k - 1); lr++) {
      const j = Math.ceil(lr / 2);
      l.push({
        name: lr === 2 * (k - 1) ? "L Final" : `L${lr}`,
        bars: Array.from({ length: size / 2 ** (j + 1) }, () => "or"),
      });
    }
    label = `Winners bracket ${k} rounds, losers bracket ${l.length} rounds, grand final`;
    body = (
      <div className="flex flex-col gap-2.5">
        <div>
          <div className={cn(eyebrow, "mb-1.5")}>Winners</div>
          <Cols cols={w} />
        </div>
        <div>
          <div className={cn(eyebrow, "mb-1.5")}>Losers</div>
          <Cols cols={l} />
        </div>
        <div className="flex gap-2">
          <Cols
            cols={[
              { name: "Grand final", bars: ["ac"] },
              ...(config.bracketReset ? [{ name: "Reset", bars: ["dash"] as Col["bars"] }] : []),
            ]}
          />
        </div>
      </div>
    );
  } else if (format === "roundrobin" || format === "swiss") {
    const rounds = format === "swiss" ? config.swissRounds : (n % 2 === 0 ? n - 1 : n) * (config.homeAway ? 2 : 1);
    const per2 = Math.floor(n / 2);
    const shown = Math.min(rounds, 8);
    const cols: Col[] = Array.from({ length: shown }, (_, i) => ({
      name: `R${i + 1}`,
      bars: Array.from({ length: Math.min(per2, 6) }, () => "m"),
    }));
    if (rounds > shown)
      cols.push({ name: `+${rounds - shown}`, bars: Array.from({ length: Math.min(per2, 6) }, () => "dash") });
    if (config.topTwoFinal) cols.push({ name: "Final", bars: ["ac"] });
    label = `${rounds} rounds of ${per2} matches${config.topTwoFinal ? ", then a final" : ""}`;
    body = <Cols cols={cols} />;
  } else {
    const ids = groupIds(config.groupCount);
    const sizes = groupSizes(n, config.groupCount);
    const check = checkGroups(n, config.groupCount, config.advance);
    const q = knockoutSize(config);
    const ko = q >= 2 ? bracketCols(q, config.thirdPlace) : [];
    label = `${config.groupCount} groups, then ${q}-team knockout`;
    body = (
      <div className="flex flex-col gap-2.5">
        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${Math.min(ids.length, 4)}, minmax(0, 1fr))` }}
        >
          {ids.map((g, gi) => (
            <div key={g} className="rounded-lg border border-line bg-surface p-1.5">
              <b className="text-caption">{g}</b>
              {Array.from({ length: Math.max(sizes[gi] ?? 0, 0) }, (_, i) => (
                <div
                  key={i}
                  className={cn(BAR.base, "mt-1 h-2", i < config.advance && BAR.ac, !check.ok && "opacity-50")}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="text-caption font-bold text-muted">
          <span className={cn(BAR.base, BAR.ac, "mr-1.5 inline-block h-2 w-3.5")} />
          Advances
          <span className={cn(BAR.base, "mr-1.5 ml-3.5 inline-block h-2 w-3.5")} />
          Out after groups
        </div>
        {check.ok && ko.length ? <Cols cols={ko} /> : null}
      </div>
    );
  }

  return (
    <Panel aria-label="Live preview">
      <div className={panelHead}>
        <span>Live preview</span>
        <Tag tone="accent">Updates as you edit</Tag>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Matches" value={c.min === c.max ? c.min : `${c.min}–${c.max}`} />
        <Stat
          label={format === "single" || format === "double" ? "Byes" : "Rounds"}
          value={format === "single" || format === "double" ? c.byes : c.rounds}
        />
        <Stat
          label={format === "groups" ? "Knockout" : "Per team"}
          value={format === "groups" ? knockoutSize(config) : per}
        />
      </div>
      <div role="img" aria-label={label} className="overflow-x-auto rounded-xl bg-surface-2 p-3.5">
        {body}
      </div>
    </Panel>
  );
}

/** Bar styles for the schematic preview. */
const BAR = {
  base: "rounded-lg bg-line-strong",
  ac: "bg-accent outline outline-1 -outline-offset-1 outline-accent-ink",
  or: "bg-warn opacity-55",
  dash: "border-[1.5px] border-dashed border-line-strong bg-transparent",
};

function Cols({ cols }: { cols: Col[] }) {
  return (
    <div className="flex gap-2" style={{ minWidth: Math.min(cols.length * 44, 420) }}>
      {cols.map((c, i) => (
        <div
          key={i}
          className={cn(
            "flex min-w-0 flex-1 flex-col justify-center gap-1.5",
            c.bars.length === 1 && c.name !== "Final" && "w-14 flex-none",
          )}
        >
          <b className="text-center text-micro tracking-[.06em] whitespace-nowrap text-muted uppercase">{c.name}</b>
          {c.bars.map((b, j) => (
            <div
              key={j}
              className={cn(
                BAR.base,
                "h-4",
                b === "ac" && BAR.ac,
                b === "or" && BAR.or,
                (b === "dash" || b === "bye") && BAR.dash,
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
