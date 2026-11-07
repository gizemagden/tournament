import { useRef, useState } from "react";
import { shuffle } from "../../model/core.ts";
import { nextPow2 } from "../../model/elim.ts";
import type { Format, SeedingMode } from "../../model/types.ts";
import { Grip, Icon } from "../Icon";
import {
  Button,
  rankBadge,
  Field,
  iconGhost,
  IconButton,
  Input,
  Note,
  Option,
  Panel,
  panelHead,
  Pill,
  Seg,
  SegButton,
  Tag,
  Textarea,
} from "../kit";
import { cn } from "../cn";
import { byeExplanation, csvImportMessage } from "../summaries";
import { duplicateNames, newId, parseCsv, parseTeamLines, placeholderTeams, type DraftTeam } from "./draft";

interface Props {
  format: Format;
  teams: DraftTeam[];
  setTeams: (t: DraftTeam[]) => void;
  seeding: SeedingMode;
  setSeeding: (s: SeedingMode) => void;
}

const PRESETS = [4, 8, 16, 32, 64];
type InputTab = "type" | "paste" | "csv";

export function TeamsEditor({ format, teams, setTeams, seeding, setSeeding }: Props) {
  const [tab, setTab] = useState<InputTab>("paste");
  const [text, setText] = useState("");
  const [single, setSingle] = useState("");
  const [other, setOther] = useState(false);
  const [csvNote, setCsvNote] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ before: DraftTeam[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const n = teams.length;
  const dup = duplicateNames(teams);

  const parsed = parseTeamLines(
    text,
    teams.map((x) => x.name),
  );
  const pasteHasText = text.trim().length > 0;

  function setCount(count: number) {
    if (count < n) setTeams(teams.slice(0, count));
    else setTeams([...teams, ...placeholderTeams(count - n, n)]);
    setOther(false);
  }

  function addParsed(list: Array<{ name: string; rating?: number }>) {
    if (list.length === 0) return;
    setTeams([...teams, ...list.map((x) => ({ id: newId(), name: x.name, rating: x.rating }))]);
  }

  function move(from: string, to: string) {
    if (from === to) return;
    const a = [...teams];
    const i = a.findIndex((x) => x.id === from);
    const j = a.findIndex((x) => x.id === to);
    if (i < 0 || j < 0) return;
    const [item] = a.splice(i, 1);
    a.splice(j, 0, item!);
    setTeams(a);
    if (seeding === "random") setSeeding("manual");
  }

  function nudge(id: string, delta: number) {
    const i = teams.findIndex((x) => x.id === id);
    const j = i + delta;
    if (j < 0 || j >= teams.length) return;
    move(id, teams[j]!.id);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    const text2 = await file.text();
    const { teams: found, dupes } = parseCsv(text2);
    const unique = found.filter((f) => !teams.some((x) => x.name.toLowerCase() === f.name.toLowerCase()));
    addParsed(unique);
    setCsvNote(csvImportMessage(unique.length, file.name, dupes.length));
  }

  function template() {
    const blob = new Blob(["name,rating\nHarbor City,1610\nRed Valley,1575\n"], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "teams-template.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function reseed(mode: SeedingMode) {
    setSeeding(mode);
    if (mode === "ranking") {
      setTeams(
        teams
          .map((t, i) => ({ t, i }))
          .sort((x, y) => (y.t.rating ?? -Infinity) - (x.t.rating ?? -Infinity) || x.i - y.i)
          .map((x) => x.t),
      );
    }
  }

  const size = nextPow2(Math.max(2, n));
  const byes = size - n;
  const knockout = format === "single" || format === "double";
  const byeText = knockout ? byeExplanation(n, size) : null;
  const seedHelp =
    seeding === "random"
      ? "Seeds are drawn at random when you create the tournament. Shuffle to preview a draw."
      : seeding === "manual"
        ? "Using the list order. Drag teams (or use the arrows) to change seeds."
        : "Teams are sorted by rating, highest first. Add ratings with “Name, 1450”.";

  const empty = n === 0;

  return (
    <>
      <Panel as="section" aria-labelledby="cnt-h">
        <div className={panelHead}>
          <span id="cnt-h">How many teams?</span>
          <span className="text-body-sm text-muted">
            {n} team{n === 1 ? "" : "s"}
          </span>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Team count presets">
          {PRESETS.map((p) => (
            <Pill key={p} on={p === n && !other} aria-pressed={p === n && !other} onClick={() => setCount(p)}>
              {p}
            </Pill>
          ))}
          <Pill
            on={other || !PRESETS.includes(n)}
            aria-pressed={other || !PRESETS.includes(n)}
            onClick={() => setOther(!other)}
          >
            Other…
          </Pill>
          {other || (!PRESETS.includes(n) && n > 0) ? (
            <label className="sr-only" htmlFor="other-count">
              Number of teams
            </label>
          ) : null}
          {other ? (
            <Input
              id="other-count"
              center
              className="w-22"
              type="number"
              min={2}
              max={128}
              defaultValue={n || 8}
              autoFocus
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                if (v >= 2 && v <= 128) setCount(v);
                setOther(true);
              }}
            />
          ) : null}
        </div>
        {byeText ? (
          empty ? (
            <span className="text-body-sm text-muted">Set automatically from your list.</span>
          ) : (
            <Note className="text-body-sm">{byeText}</Note>
          )
        ) : empty ? (
          <span className="text-body-sm text-muted">Set automatically from your list.</span>
        ) : null}
      </Panel>

      <Panel as="section" aria-labelledby="tm-h">
        <div className={cn(panelHead, "flex-wrap")}>
          <span id="tm-h">Teams</span>
          <span className="text-body-sm font-semibold text-muted">
            {empty ? "0 added · need at least 2" : "Top of list = seed 1"}
          </span>
        </div>

        {empty ? (
          <div className="flex flex-col gap-3 rounded-[14px] border-2 border-dashed border-line-strong p-5">
            <div>
              <b className="text-base">No teams yet</b>
              <p className="mt-1 text-muted">
                Paste a list, import a CSV file, or type names one by one. Not ready? Start with placeholders and rename
                them later.
              </p>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2.5">
              <Option onClick={() => setTab("paste")}>
                <span>
                  <b>Paste a list</b>
                  <br />
                  <span className="text-xs text-muted">One team per line, duplicates removed</span>
                </span>
              </Option>
              <Option
                onClick={() => {
                  setTab("csv");
                  fileRef.current?.click();
                }}
              >
                <span>
                  <b>Import CSV</b>
                  <br />
                  <span className="text-xs text-muted">name, rating (optional)</span>
                </span>
              </Option>
              <Option onClick={() => setTab("type")}>
                <span>
                  <b>Type names</b>
                  <br />
                  <span className="text-xs text-muted">Press Enter after each</span>
                </span>
              </Option>
              <Option onClick={() => setTeams(placeholderTeams(8))}>
                <span>
                  <b>Use 8 placeholders</b>
                  <br />
                  <span className="text-xs text-muted">“Team 1” … “Team 8”</span>
                </span>
              </Option>
            </div>
          </div>
        ) : null}

        <Seg full role="tablist" aria-label="How to add teams">
          {(
            [
              ["type", "Type"],
              ["paste", "Paste list"],
              ["csv", "CSV"],
            ] as const
          ).map(([k, l]) => (
            <SegButton key={k} role="tab" aria-selected={tab === k} on={tab === k} onClick={() => setTab(k)}>
              {l}
            </SegButton>
          ))}
        </Seg>

        {tab === "type" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const nm = single.trim();
              if (!nm) return;
              addParsed(
                parseTeamLines(
                  nm,
                  teams.map((x) => x.name),
                ).teams,
              );
              setSingle("");
            }}
            className="flex gap-2"
          >
            <label className="sr-only" htmlFor="new-team">
              New team name
            </label>
            <Input
              id="new-team"
              placeholder="New team name"
              value={single}
              onChange={(e) => setSingle(e.target.value)}
            />
            <Button type="submit" variant="primary" disabled={!single.trim()}>
              Add
            </Button>
          </form>
        ) : null}

        {tab === "paste" ? (
          <>
            <Field htmlFor="paste-ta">
              One team per line
              <Textarea
                id="paste-ta"
                placeholder={"Harbor City\nRed Valley\nGranite FC, 1450"}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </Field>
            <span className="text-xs text-muted">
              Blank lines and duplicates are removed. A number after a comma becomes the team’s rating, e.g. “Granite
              FC, 1450”.
            </span>
            {pasteHasText ? (
              <Note role="status">
                <b>
                  {parsed.teams.length} team{parsed.teams.length === 1 ? "" : "s"} found
                </b>
                {parsed.dupes.length ? (
                  <>
                    {" "}
                    · {parsed.dupes.length} duplicate{parsed.dupes.length === 1 ? "" : "s"} removed:{" "}
                    {parsed.dupes.map((d) => (
                      <span key={d.line}>
                        <b>{d.name}</b> (line {d.line}){" "}
                      </span>
                    ))}
                  </>
                ) : null}
              </Note>
            ) : null}
            <Button
              variant="primary"
              disabled={parsed.teams.length === 0}
              onClick={() => {
                addParsed(parsed.teams);
                setText("");
              }}
            >
              Add {parsed.teams.length || ""} team{parsed.teams.length === 1 ? "" : "s"}
            </Button>
          </>
        ) : null}

        {tab === "csv" ? (
          <div className="flex flex-col gap-2.5">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv,text/plain"
              className="sr-only"
              aria-label="Choose a CSV file"
              onChange={(e) => {
                void onFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <Button onClick={() => fileRef.current?.click()}>Choose a CSV file</Button>
            <span className="text-xs text-muted">
              Columns: <b>name</b>, rating (optional). First row can be a header.
            </span>
            <Button onClick={template}>
              <Icon name="download" size={16} />
              Download template
            </Button>
            {csvNote ? <Note role="status">{csvNote}</Note> : null}
          </div>
        ) : null}

        {!empty ? (
          <ol className="m-0 flex list-none flex-col gap-1.5 p-0" aria-label="Team list in seed order">
            {teams.map((tm, i) => {
              const isDup = dup.has(tm.name.trim().toLowerCase());
              return (
                <li
                  key={tm.id}
                  className={cn(
                    "flex min-h-12 items-center gap-2 rounded-[10px] border border-line bg-surface",
                    "pr-2 font-semibold",
                    isDup && "border-2 border-danger",
                    dragId === tm.id && "border-2 border-fg shadow-pop",
                    overId === tm.id && dragId !== tm.id && "shadow-[0_-3px_0_var(--color-fg)]",
                  )}
                  draggable
                  onDragStart={() => setDragId(tm.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOverId(tm.id);
                  }}
                  onDragEnd={() => {
                    setDragId(null);
                    setOverId(null);
                  }}
                  onDrop={() => {
                    if (dragId) move(dragId, tm.id);
                    setDragId(null);
                    setOverId(null);
                  }}
                >
                  <span
                    className={cn(
                      "flex w-9 cursor-grab touch-none items-center justify-center self-stretch",
                      "text-muted",
                      isDup && "text-danger",
                    )}
                    aria-hidden="true"
                  >
                    {isDup ? <Icon name="alert" size={16} /> : <Grip />}
                  </span>
                  <span className={rankBadge}>{i + 1}</span>
                  <input
                    className={cn("min-h-11 min-w-0 flex-1 border-0 bg-transparent font-semibold text-inherit")}
                    aria-label={`Team ${i + 1} name`}
                    value={tm.name}
                    onFocus={(e) => tm.placeholder && e.currentTarget.select()}
                    onChange={(e) =>
                      setTeams(
                        teams.map((x) => (x.id === tm.id ? { ...x, name: e.target.value, placeholder: false } : x)),
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.altKey && e.key === "ArrowUp") {
                        e.preventDefault();
                        nudge(tm.id, -1);
                      }
                      if (e.altKey && e.key === "ArrowDown") {
                        e.preventDefault();
                        nudge(tm.id, 1);
                      }
                    }}
                  />
                  {isDup ? <Tag tone="danger">Duplicate</Tag> : null}
                  {tm.rating !== undefined ? (
                    <span className="text-xs text-muted tabular-nums">{tm.rating}</span>
                  ) : null}
                  {byes > 0 && knockout && i < byes && seeding !== "random" ? (
                    <Tag tone="warn" className="mobile:hidden">
                      Bye → R2
                    </Tag>
                  ) : null}
                  <IconButton
                    className={cn(iconGhost, "size-8")}
                    aria-label={`Move ${tm.name} up`}
                    disabled={i === 0}
                    onClick={() => nudge(tm.id, -1)}
                  >
                    <Icon name="down" size={14} className="rotate-180" />
                  </IconButton>
                  <IconButton
                    className={cn(iconGhost, "size-8")}
                    aria-label={`Move ${tm.name} down`}
                    disabled={i === n - 1}
                    onClick={() => nudge(tm.id, 1)}
                  >
                    <Icon name="down" size={14} />
                  </IconButton>
                  <IconButton
                    className={iconGhost}
                    aria-label={`Remove ${tm.name}`}
                    onClick={() => setTeams(teams.filter((x) => x.id !== tm.id))}
                  >
                    <Icon name="close" size={14} stroke={2.6} />
                  </IconButton>
                </li>
              );
            })}
          </ol>
        ) : null}
      </Panel>

      <Panel as="section" aria-labelledby="seed-h">
        <div className={panelHead}>
          <span id="seed-h">Seeding</span>
        </div>
        <Seg full role="radiogroup" aria-label="Seeding">
          {(
            [
              ["random", "Random"],
              ["manual", "Manual"],
              ["ranking", "By ranking"],
            ] as const
          ).map(([k, l]) => (
            <SegButton key={k} role="radio" aria-checked={seeding === k} on={seeding === k} onClick={() => reseed(k)}>
              {l}
            </SegButton>
          ))}
        </Seg>
        <span className="text-body-sm text-muted">{seedHelp}</span>
        {seeding === "random" && n > 1 ? (
          <Button
            onClick={() => {
              setPreview({ before: teams });
              setTeams(shuffle(teams));
            }}
          >
            Shuffle &amp; preview
          </Button>
        ) : null}
        {preview ? (
          <Note tone="warn" role="status" className="flex flex-col gap-2">
            <b>New seeding preview</b>
            <span className="text-body-sm">
              {teams
                .slice(0, 4)
                .map((x, i) => `${i + 1}. ${x.name}`)
                .join(" · ")}
              {n > 4 ? " …" : ""}
            </span>
            <div className="flex gap-2">
              <Button
                className="min-h-10"
                onClick={() => {
                  setTeams(preview.before);
                  setPreview(null);
                }}
              >
                Undo
              </Button>
              <Button className="min-h-10" onClick={() => setTeams(shuffle(teams))}>
                Again
              </Button>
              <Button variant="primary" className="min-h-10" onClick={() => setPreview(null)}>
                Keep
              </Button>
            </div>
          </Note>
        ) : null}
      </Panel>
    </>
  );
}
