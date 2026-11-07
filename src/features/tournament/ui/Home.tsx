import { cn } from "./cn";
import { useState } from "react";
import { getChampion, progress } from "../model/core.ts";
import type { Format, Tournament } from "../model/types.ts";
import { FormatGlyph, Icon } from "./Icon";
import { FORMAT_FULL, FORMAT_LABEL, FORMATS } from "./labels";
import { Brand, Button, display, eyebrow, IconButton, Input, Note, Page, Panel, Spacer, Tag, Topbar } from "./kit";

interface Props {
  tournaments: Tournament[];
  drafts: boolean;
  onNew: (f?: Format) => void;
  onSample: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onResumeDraft: () => void;
  onOpenLink: (url: string) => void;
  themeToggle: React.ReactNode;
}

const STARTERS: Record<Format, string> = {
  single: "8 teams · 7 matches",
  double: "8 teams · 14 matches",
  roundrobin: "6 teams · 15 matches",
  groups: "16 teams · 32 matches",
  swiss: "8 teams · 3 rounds",
};

export function Home({
  tournaments,
  drafts,
  onNew,
  onSample,
  onOpen,
  onDelete,
  onResumeDraft,
  onOpenLink,
  themeToggle,
}: Props) {
  const [link, setLink] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const empty = tournaments.length === 0;
  return (
    <>
      <Topbar>
        <Brand>
          <span className="flex size-8 items-center justify-center rounded-[9px] bg-accent text-on-accent">
            <Icon name="trophy" size={18} stroke={2.2} />
          </span>
          Bracket Studio
        </Brand>
        <Spacer />
        {themeToggle}
      </Topbar>
      <Page as="main" className="max-w-[1120px] flex-col flex-nowrap items-stretch gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className={`${display} text-[clamp(34px,5vw,48px)]`}>My tournaments</h1>
          {!empty ? (
            <Button variant="primary" size="lg" onClick={() => onNew()}>
              <Icon name="plus" size={18} stroke={2.6} />
              New tournament
            </Button>
          ) : null}
        </div>

        {drafts ? (
          <Note tone="warn" className="flex flex-wrap items-center gap-3">
            <span className="min-w-50 flex-1">
              <b>You have an unfinished draft.</b> Pick up where you left off.
            </span>
            <Button onClick={onResumeDraft}>Resume draft</Button>
          </Note>
        ) : null}

        {empty ? (
          <section
            className={cn(
              "flex flex-col items-start gap-4 rounded-[20px] border-2 border-dashed",
              "border-line-strong bg-surface px-8 py-12 mobile:px-5 mobile:py-7",
            )}
            aria-labelledby="eh"
          >
            <h2 id="eh" className={`${display} text-[clamp(30px,5vw,44px)]`}>
              Run your first tournament
            </h2>
            <p className="max-w-[520px] text-body-lg text-muted">
              Pick a format, add teams, share the link. Sensible defaults are filled in — it takes about a minute.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="primary" size="lg" onClick={() => onNew()}>
                Create tournament
              </Button>
              <Button size="lg" onClick={onSample}>
                Try a sample bracket
              </Button>
            </div>
          </section>
        ) : (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3 p-0">
            {tournaments.map((t) => {
              const champ = getChampion(t);
              const p = progress(t);
              return (
                <Panel as="li" key={t.id} className="gap-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    <Tag>{FORMAT_LABEL[t.config.format]}</Tag>
                    {champ ? (
                      <Tag tone="accent">Complete</Tag>
                    ) : p.played > 0 ? (
                      <Tag tone="live">In progress</Tag>
                    ) : (
                      <Tag>Not started</Tag>
                    )}
                  </div>
                  <h2 className={`${display} text-title-lg [overflow-wrap:anywhere]`}>{t.name}</h2>
                  <span className="text-muted">
                    {t.teams.length} teams · {p.played} of {p.total} matches played
                    {champ ? ` · Champion: ${champ}` : ""}
                  </span>
                  <div className="h-1.5 rounded-[3px] bg-surface-3" aria-hidden="true">
                    <div
                      className={cn("h-1.5 rounded-[3px] bg-accent shadow-[inset_0_0_0_1px_var(--color-accent-ink)]")}
                      style={{ width: `${p.total ? (p.played / p.total) * 100 : 0}%` }}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="primary" className="flex-1" onClick={() => onOpen(t.id)}>
                      Open
                    </Button>
                    {confirmId === t.id ? (
                      <Button
                        variant="danger"
                        onClick={() => {
                          onDelete(t.id);
                          setConfirmId(null);
                        }}
                      >
                        Delete?
                      </Button>
                    ) : (
                      <IconButton aria-label={`Delete ${t.name}`} onClick={() => setConfirmId(t.id)}>
                        <Icon name="trash" size={16} stroke={2} />
                      </IconButton>
                    )}
                  </div>
                </Panel>
              );
            })}
          </ul>
        )}

        <section aria-labelledby="sf">
          <h2 id="sf" className={`${eyebrow} mb-3`}>
            {empty ? "Or start from a format" : "Start from a format"}
          </h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-2.5">
            {FORMATS.map((f) => (
              <button
                key={f}
                type="button"
                className={cn(
                  "flex w-full flex-col items-start gap-2 rounded-2xl border border-line bg-surface",
                  "p-3.5 text-left text-fg",
                )}
                onClick={() => onNew(f)}
              >
                <span className="flex h-[60px] w-full flex-none items-center justify-center rounded-[10px] bg-surface-2 text-muted">
                  <FormatGlyph format={f} />
                </span>
                <b>{FORMAT_FULL[f]}</b>
                <span className="text-xs text-muted">{STARTERS[f]}</span>
              </button>
            ))}
          </div>
        </section>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (link.trim()) onOpenLink(link.trim());
          }}
          className="flex flex-wrap gap-2"
        >
          <label className="sr-only" htmlFor="share-link">
            Open a shared link
          </label>
          <Input
            id="share-link"
            className="min-w-55 flex-1"
            placeholder="Paste a shared tournament link to view it"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
          <Button type="submit" disabled={!link.trim()}>
            Open link
          </Button>
        </form>
      </Page>
    </>
  );
}
