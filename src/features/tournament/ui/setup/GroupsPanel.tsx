import { countMatches, groupSizes, knockoutSize, type GroupCheck } from "../../model/core.ts";
import { nextPow2 } from "../../model/elim.ts";
import type { TournamentConfig } from "../../model/types.ts";
import { Note, Panel, panelHead, Tag } from "../kit";
import { CountStepper, SegmentedField, SettingRow, SettingSwitch } from "./controls";

interface Props {
  n: number;
  config: TournamentConfig;
  check: GroupCheck;
  patch: (c: Partial<TournamentConfig>) => void;
}

const KNOCKOUT_START: Record<number, string> = { 2: "final", 4: "semi-finals", 8: "quarter-finals" };

export function GroupsPanel({ n, config, check, patch }: Props) {
  const size = knockoutSize(config);
  const bracketSize = nextPow2(size);
  const missing = bracketSize - size;
  const groupsHelp =
    !check.ok && check.maxGroups < config.groupCount
      ? `Max ${check.maxGroups} for ${n} teams`
      : `${groupSizes(n, config.groupCount).join(" / ")} teams in each`;

  return (
    <Panel as="section" aria-labelledby="gs-h">
      <div className={panelHead}>
        <span id="gs-h">Group structure</span>
        <Tag tone={check.ok ? "accent" : "danger"}>{check.ok ? "Valid" : "Invalid"}</Tag>
      </div>
      <SettingRow title="Groups" help={groupsHelp}>
        <CountStepper
          value={config.groupCount}
          min={1}
          max={8}
          onChange={(v) => patch({ groupCount: v })}
          label="groups"
        />
      </SettingRow>
      <div>
        <b>Advance from each group</b>
      </div>
      <SegmentedField
        value={config.advance}
        options={[
          [1, "Top 1"],
          [2, "Top 2"],
          [3, "Top 3"],
        ]}
        onChange={(v) => patch({ advance: v, wildcards: 0 })}
        label="Advance from each group"
      />
      {check.ok ? (
        <>
          <Note>
            <b>{size} teams</b> reach the knockout → starts at the{" "}
            <b>{KNOCKOUT_START[bracketSize] ?? `round of ${bracketSize}`}</b>. {countMatches(n, config).min} matches in
            total.
          </Note>
          {missing > 0 ? (
            <SettingSwitch
              on={config.wildcards > 0}
              onChange={(v) => patch({ wildcards: v ? missing : 0 })}
              title="Best runners-up fill the bracket"
              help={`Adds the ${missing} best next-placed team${missing === 1 ? "" : "s"} instead of byes`}
            />
          ) : null}
        </>
      ) : null}
    </Panel>
  );
}
