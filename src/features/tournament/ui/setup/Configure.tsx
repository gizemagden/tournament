import { checkGroups } from "../../model/core.ts";
import type { TournamentConfig } from "../../model/types.ts";
import { Icon } from "../Icon";
import { FORMAT_FULL } from "../labels";
import {
  Button,
  Chip,
  ColMain,
  ColSide,
  display,
  Field,
  IconButton,
  Input,
  Page,
  Panel,
  panelHead,
  Spacer,
  Step,
  StickyFooter,
  Tag,
  Topbar,
} from "../kit";
import { createButtonLabel } from "../summaries";
import { GroupsPanel } from "./GroupsPanel";
import { RoundRobinPanel, SwissPanel } from "./FormatPanels";
import { OptionsPanel } from "./OptionsPanel";
import { Preview } from "./Preview";
import { ProblemPanel } from "./ProblemPanel";
import { SchedulePanel } from "./SchedulePanel";
import { TeamsEditor } from "./TeamsEditor";
import { matchSummary, problemsOf, type Draft } from "./draft";
import { groupQuickFixes } from "./quickFixes";

interface Props {
  draft: Draft;
  setDraft: (d: Draft) => void;
  onBackToFormat: () => void;
  onCreate: () => void;
  onSaveDraft: () => void;
  onCancel: () => void;
  draftSaved: boolean;
  themeToggle: React.ReactNode;
}

export function Configure({
  draft,
  setDraft,
  onBackToFormat,
  onCreate,
  onSaveDraft,
  onCancel,
  draftSaved,
  themeToggle,
}: Props) {
  const { format, config, teams } = draft;
  const n = teams.length;
  const empty = n === 0;
  const blocking = problemsOf(draft).filter((p) => p.blocking);
  const hasProblems = blocking.length > 0;
  const patch = (c: Partial<TournamentConfig>) => setDraft({ ...draft, config: { ...config, ...c } });
  const groupCheck = format === "groups" ? checkGroups(n, config.groupCount, config.advance) : null;
  const groupsInvalid = !!groupCheck && !groupCheck.ok;
  const fixes = groupCheck ? groupQuickFixes(draft, groupCheck, patch, setDraft) : [];
  const formatName = FORMAT_FULL[format];
  const createLabel = createButtonLabel({ blocking: hasProblems, invalidGroups: groupsInvalid, noTeams: empty });

  return (
    <>
      <Topbar>
        <IconButton className="hidden mobile:inline-flex" aria-label="Back to format" onClick={onBackToFormat}>
          <Icon name="back" size={20} stroke={2.2} />
        </IconButton>
        <div className="font-extrabold">New tournament</div>
        <span className="text-xs font-semibold text-muted mobile:hidden">Step 2 of 2</span>
        <Spacer />
        <Button className="mobile:hidden" onClick={onSaveDraft}>
          {draftSaved ? "Draft saved" : "Save draft"}
        </Button>
        <Button variant="primary" className="mobile:hidden" disabled={hasProblems} onClick={onCreate}>
          Create tournament
        </Button>
        {themeToggle}
      </Topbar>
      <Page>
        <SetupSteps
          formatName={formatName}
          teamCount={n}
          problemCount={blocking.length}
          onBackToFormat={onBackToFormat}
        />

        <ColMain as="main" className="flex-[999_1_560px]">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className={`${display} text-[clamp(32px,5vw,44px)]`}>{formatName}</h1>
            <Chip className="hidden mobile:inline-flex" onClick={onBackToFormat}>
              Change
            </Chip>
          </div>

          {hasProblems && !empty ? (
            <ProblemPanel title={blocking[0]!.title} detail={blocking[0]!.detail} fixes={fixes} />
          ) : null}

          <Panel as="section">
            <Field htmlFor="tn">
              Tournament name
              <Input
                id="tn"
                placeholder="e.g. Saturday Cup"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </Field>
          </Panel>

          <TeamsEditor
            format={format}
            teams={teams}
            setTeams={(t) => setDraft({ ...draft, teams: t })}
            seeding={config.seeding}
            setSeeding={(s) => patch({ seeding: s })}
          />

          {groupCheck ? <GroupsPanel n={n} config={config} check={groupCheck} patch={patch} /> : null}
          {format === "swiss" ? <SwissPanel n={n} config={config} patch={patch} /> : null}
          {format === "roundrobin" ? <RoundRobinPanel n={n} config={config} patch={patch} /> : null}
          <OptionsPanel format={format} n={n} config={config} patch={patch} />
          <SchedulePanel schedule={draft.schedule} onChange={(schedule) => setDraft({ ...draft, schedule })} />

          <StickyFooter className="hidden pb-4 mobile:flex">
            <div className="flex justify-between text-xs text-muted">
              <span>{matchSummary(draft)}</span>
              <span>{format === "swiss" ? `${config.swissRounds} rounds` : "Defaults applied"}</span>
            </div>
            <Button variant="primary" size="lg" block disabled={hasProblems} onClick={onCreate}>
              {createLabel}
            </Button>
          </StickyFooter>
        </ColMain>

        <ColSide aria-label="Live preview">
          {groupsInvalid ? (
            <Panel>
              <div className={panelHead}>
                <span>Live preview</span>
                <Tag tone="danger">Can’t build</Tag>
              </div>
              <span className="text-muted">Fix the group setup on the left to see the bracket.</span>
            </Panel>
          ) : hasProblems ? (
            <Panel>
              <div className={panelHead}>
                <span>Live preview</span>
              </div>
              <span className="text-muted">
                Add at least 2 teams to see your bracket and enable “Create tournament”.
              </span>
            </Panel>
          ) : (
            <Preview format={format} n={n} config={config} />
          )}
          <div className="flex flex-col gap-2.5 mobile:hidden">
            <Button onClick={onCancel}>Cancel</Button>
          </div>
        </ColSide>
      </Page>
    </>
  );
}

interface SetupStepsProps {
  formatName: string;
  teamCount: number;
  problemCount: number;
  onBackToFormat: () => void;
}

/** Left-hand progress list: format (done) → teams & settings (current). */
function SetupSteps({ formatName, teamCount, problemCount, onBackToFormat }: SetupStepsProps) {
  const hasProblems = problemCount > 0;
  return (
    <nav aria-label="Setup steps" className="flex min-w-50 flex-[0_1_220px] flex-col gap-1 mobile:hidden">
      <Step as="button" state="done" badge={<Icon name="check" size={14} stroke={3.5} />} onClick={onBackToFormat}>
        <span className="flex flex-col">
          <span className="font-bold">Format</span>
          <span className="text-xs text-muted">{formatName}</span>
        </span>
      </Step>
      <Step state={hasProblems ? "bad" : "cur"} badge={hasProblems ? "!" : "2"} aria-current="step">
        <span className="flex flex-col">
          <span className="font-bold">Teams &amp; settings</span>
          <span className="text-xs text-muted">
            {hasProblems ? `${problemCount} problem${problemCount === 1 ? "" : "s"}` : `${teamCount} teams`}
          </span>
        </span>
      </Step>
    </nav>
  );
}
