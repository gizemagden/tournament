import { countMatches } from "../../model/core.ts";
import { recommendedSwissRounds } from "../../model/swiss.ts";
import type { TournamentConfig } from "../../model/types.ts";
import { Note, Panel, panelHead, Tag } from "../kit";
import { CountStepper, SegmentedField, SettingRow } from "./controls";

interface Props {
  n: number;
  config: TournamentConfig;
  patch: (c: Partial<TournamentConfig>) => void;
}

function swissAdvice(n: number, rounds: number): string {
  const advice =
    rounds < 3
      ? "Fewer than 3 rounds may leave several teams tied at the top."
      : rounds === recommendedSwissRounds(n)
        ? `${rounds} rounds is enough to find a clear winner among ${n} teams. No one is knocked out.`
        : "More rounds = a fairer final table, but a longer day.";
  return n % 2 === 1 ? `${advice} An odd count gives one team a bye each round (counts as a win).` : advice;
}

export function SwissPanel({ n, config, patch }: Props) {
  const maxRounds = Math.max(1, n - 1);
  return (
    <Panel as="section" aria-labelledby="r-h">
      <div className={panelHead}>
        <span id="r-h">Rounds</span>
        <Tag tone="accent">Recommended: {Math.min(recommendedSwissRounds(n), maxRounds)}</Tag>
      </div>
      <SettingRow title="Number of rounds" help="Everyone plays every round">
        <CountStepper
          value={Math.min(config.swissRounds, maxRounds)}
          min={1}
          max={maxRounds}
          onChange={(v) => patch({ swissRounds: v })}
          label="rounds"
        />
      </SettingRow>
      <Note>{swissAdvice(n, config.swissRounds)}</Note>
    </Panel>
  );
}

export function RoundRobinPanel({ n, config, patch }: Props) {
  const counts = countMatches(n, config);
  const finalMatches = config.topTwoFinal ? 1 : 0;
  return (
    <Panel as="section" aria-labelledby="l-h">
      <div className={panelHead}>
        <span id="l-h">Matches</span>
      </div>
      <b>Each pair plays</b>
      <SegmentedField
        value={config.homeAway ? "ha" : "once"}
        options={[
          ["once", "Once"],
          ["ha", "Home & away"],
        ]}
        onChange={(v) => patch({ homeAway: v === "ha" })}
        label="Each pair plays"
      />
      <Note>
        {n} teams → {counts.rounds - finalMatches} rounds, {counts.min - finalMatches} matches
        {n > 10 ? ". That gets long — consider groups + knockout." : "."}
      </Note>
    </Panel>
  );
}
