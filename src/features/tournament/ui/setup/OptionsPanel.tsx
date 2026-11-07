import { useState } from "react";
import type { Format, TieRule, TournamentConfig } from "../../model/types.ts";
import { Icon } from "../Icon";
import { cn } from "../cn";
import { Field, iconGhost, IconButton, Input, Panel, panelHead, rankBadge } from "../kit";
import { advancedSummary } from "../summaries";
import { SegmentedField, SettingSwitch } from "./controls";

interface Props {
  format: Format;
  n: number;
  config: TournamentConfig;
  patch: (c: Partial<TournamentConfig>) => void;
}

const TIE_LABEL: Record<TieRule, string> = {
  gd: "Goal difference",
  gf: "Goals scored",
  h2h: "Head-to-head result",
  opp: "Opponents’ points",
};

const tieRow =
  "flex min-h-11 items-center gap-2 rounded-[10px] border border-line bg-surface pl-2.5 pr-2 font-semibold";

/** Switches that are always visible, plus a collapsible "Advanced" block. */
export function OptionsPanel({ format, n, config, patch }: Props) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const isLeagueLike = format === "roundrobin" || format === "swiss";
  return (
    <Panel as="section" aria-labelledby="o-h">
      <div className={panelHead}>
        <span id="o-h">Options</span>
      </div>
      {format === "single" || format === "groups" ? (
        <SettingSwitch
          on={config.thirdPlace && (format === "single" ? n >= 4 : true)}
          disabled={format === "single" && n < 4}
          onChange={(v) => patch({ thirdPlace: v })}
          title="Third-place playoff"
          help={n < 4 && format === "single" ? "Needs at least 4 teams" : "Semi-final losers play for bronze"}
        />
      ) : null}
      {format === "double" ? (
        <SettingSwitch
          on={config.bracketReset}
          onChange={(v) => patch({ bracketReset: v })}
          title="Bracket reset"
          help="If the losers-bracket team wins the grand final, play once more"
        />
      ) : null}
      {isLeagueLike ? (
        <SettingSwitch
          on={config.topTwoFinal}
          onChange={(v) => patch({ topTwoFinal: v })}
          title="Top 2 play a final"
          help="Otherwise the table leader is champion"
        />
      ) : null}

      <button
        type="button"
        aria-expanded={advancedOpen}
        onClick={() => setAdvancedOpen(!advancedOpen)}
        className={cn(
          "flex min-h-11 w-full items-center justify-between border-0 border-t border-line",
          "bg-transparent pt-2 text-fg",
        )}
      >
        <span className="font-bold">Advanced</span>
        <span className="flex items-center gap-1.5 text-xs text-muted">
          {advancedSummary(format, config)}
          <Icon name="down" size={18} className={advancedOpen ? "rotate-180" : undefined} />
        </span>
      </button>
      {advancedOpen ? <AdvancedOptions format={format} config={config} patch={patch} /> : null}
    </Panel>
  );
}

interface AdvancedProps {
  format: Format;
  config: TournamentConfig;
  patch: (c: Partial<TournamentConfig>) => void;
}

function AdvancedOptions({ format, config, patch }: AdvancedProps) {
  const knockout = format === "single" || format === "double" || format === "groups";
  const hasPoints = format === "roundrobin" || format === "swiss" || format === "groups";
  return (
    <div className="flex flex-col gap-3.5">
      {format === "single" || format === "groups" ? (
        <>
          <div>
            <b>{format === "groups" ? "Knockout series" : "Series length"}</b>
          </div>
          <SegmentedField
            value={config.boEarly}
            options={[
              [1, "Best of 1"],
              [3, "Best of 3"],
              [5, "Best of 5"],
            ]}
            onChange={(v) => patch({ boEarly: v, boFinal: v })}
            label="Series length"
          />
        </>
      ) : null}
      {format === "double" ? (
        <>
          <div>
            <b>Early rounds</b>
          </div>
          <SegmentedField
            value={config.boEarly}
            options={[
              [1, "Best of 1"],
              [3, "Best of 3"],
            ]}
            onChange={(v) => patch({ boEarly: v })}
            label="Early rounds"
          />
          <div>
            <b>Finals</b> <span className="text-xs text-muted">(W final, L final, grand final)</span>
          </div>
          <SegmentedField
            value={config.boFinal}
            options={[
              [3, "Best of 3"],
              [5, "Best of 5"],
            ]}
            onChange={(v) => patch({ boFinal: v })}
            label="Finals"
          />
        </>
      ) : null}
      {format === "single" || format === "double" ? (
        <>
          <div>
            <b>Byes go to</b>
          </div>
          <SegmentedField
            value={config.byesTo}
            options={[
              ["top", "Top seeds"],
              ["random", "Random teams"],
            ]}
            onChange={(v) => patch({ byesTo: v })}
            label="Byes go to"
          />
        </>
      ) : null}
      {knockout ? (
        <>
          <div>
            <b>Ties in a knockout match</b>
          </div>
          <SegmentedField
            value={config.ties}
            options={[
              ["pens", "Penalties"],
              ["et", "Extra time"],
              ["pick", "Pick winner"],
            ]}
            onChange={(v) => patch({ ties: v })}
            label="Ties in a knockout match"
          />
        </>
      ) : null}
      {format === "groups" ? (
        <>
          <div>
            <b>Group matches</b>
          </div>
          <SegmentedField
            value={config.homeAway ? "ha" : "once"}
            options={[
              ["once", "Play once"],
              ["ha", "Home & away"],
            ]}
            onChange={(v) => patch({ homeAway: v === "ha" })}
            label="Group matches"
          />
        </>
      ) : null}
      {hasPoints ? <PointsAndTiebreakers config={config} patch={patch} /> : null}
    </div>
  );
}

function PointsAndTiebreakers({ config, patch }: Pick<AdvancedProps, "config" | "patch">) {
  const moveTiebreaker = (index: number, delta: number) => {
    const next = [...config.tiebreakers];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target]!, next[index]!];
    patch({ tiebreakers: next });
  };
  const last = config.tiebreakers.length - 1;
  return (
    <>
      <div>
        <b>Points per result</b>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {(["w", "d", "l"] as const).map((k) => (
          <Field key={k}>
            {k === "w" ? "Win" : k === "d" ? "Draw" : "Loss"}
            <Input
              center
              type="number"
              min={0}
              max={9}
              value={config.points[k]}
              onChange={(e) =>
                patch({ points: { ...config.points, [k]: Math.max(0, parseInt(e.target.value, 10) || 0) } })
              }
            />
          </Field>
        ))}
      </div>
      <div>
        <b>Tiebreakers, in order</b>
      </div>
      <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
        {config.tiebreakers.map((rule, i) => (
          <li key={rule} className={tieRow}>
            <span className={rankBadge}>{i + 1}</span>
            <span className="flex-1">{TIE_LABEL[rule]}</span>
            <IconButton
              className={cn(iconGhost, "bg-surface")}
              aria-label={`Move ${TIE_LABEL[rule]} up`}
              disabled={i === 0}
              onClick={() => moveTiebreaker(i, -1)}
            >
              <Icon name="down" size={14} className="rotate-180" />
            </IconButton>
            <IconButton
              className={cn(iconGhost, "bg-surface")}
              aria-label={`Move ${TIE_LABEL[rule]} down`}
              disabled={i === last}
              onClick={() => moveTiebreaker(i, 1)}
            >
              <Icon name="down" size={14} />
            </IconButton>
          </li>
        ))}
        <li className={cn(tieRow, "text-muted")}>
          <span className={rankBadge}>{config.tiebreakers.length + 1}</span>
          Organizer decides
        </li>
      </ol>
    </>
  );
}
