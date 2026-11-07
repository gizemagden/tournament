import { useCallback, useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import { createTournament } from "@/features/tournament/model/core.ts";
import {
  decodeTournament,
  encodeTournament,
  loadTournaments,
  saveTournaments,
} from "@/features/tournament/model/storage.ts";
import type { Format, Tournament } from "@/features/tournament/model/types.ts";
import { useTheme } from "@/features/tournament/hooks/useTheme";
import { Home } from "@/features/tournament/ui/Home";
import { Icon } from "@/features/tournament/ui/Icon";
import { IconButton, Button, Note, Page } from "@/features/tournament/ui/kit";
import { TournamentPage } from "@/features/tournament/ui/TournamentPage";
import { Configure } from "@/features/tournament/ui/setup/Configure";
import { FormatPicker } from "@/features/tournament/ui/setup/FormatPicker";
import { changeFormat, newDraft, sampleTeams, type Draft } from "@/features/tournament/ui/setup/draft";

type Screen =
  { name: "home" } | { name: "pick" } | { name: "config" } | { name: "tournament"; id: string } | { name: "shared" };

const DRAFT_KEY = "bracket-studio:draft:v2";

function readDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const { mode, toggle } = useTheme();
  const [list, setList] = useState<Tournament[]>(loadTournaments);
  const [screen, setScreen] = useState<Screen>(() => {
    const id = new URL(window.location.href).searchParams.get("t");
    return id && loadTournaments().some((t) => t.id === id) ? { name: "tournament", id } : { name: "home" };
  });
  const [shared, setShared] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(() => new URL(window.location.href).searchParams.has("b"));
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => newDraft("single"));
  const [hasDraft, setHasDraft] = useState(() => readDraft() !== null);
  const [draftSaved, setDraftSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const persist = useCallback((fn: (prev: Tournament[]) => Tournament[]) => {
    setList((prev) => {
      const next = fn(prev);
      saveTournaments(next);
      return next;
    });
  }, []);

  /** Show a decoded share link read-only, or flag the failure. */
  const showShared = useCallback((t: Tournament | null) => {
    if (t) {
      setShared(t);
      setScreen({ name: "shared" });
    } else {
      setFailed(true);
    }
    setLoading(false);
  }, []);

  // open a shared link straight from the URL
  useEffect(() => {
    const encoded = new URL(window.location.href).searchParams.get("b");
    if (encoded) void decodeTournament(encoded).then(showShared);
  }, [showShared]);

  /** Point the address bar at a tournament (or at the home page when `id` is null). */
  function setUrlTournament(id: string | null) {
    const u = new URL(window.location.href);
    u.search = "";
    if (id) u.searchParams.set("t", id);
    window.history.replaceState({}, "", u.toString());
  }

  function goHome() {
    setUrlTournament(null);
    setShared(null);
    setScreen({ name: "home" });
  }

  function startNew(f?: Format) {
    setDraft(newDraft(f ?? "single"));
    setScreen(f ? { name: "config" } : { name: "pick" });
  }

  function create() {
    const t = createTournament({
      name: draft.name,
      teams: draft.teams.map((x) => ({ name: x.name.trim(), rating: x.rating })),
      config: draft.config,
      schedule: draft.schedule,
    });
    persist((prev) => [t, ...prev]);
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
    setHasDraft(false);
    setUrlTournament(t.id);
    setScreen({ name: "tournament", id: t.id });
  }

  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* ignore */
    }
    setHasDraft(true);
    setDraftSaved(true);
    window.setTimeout(() => setDraftSaved(false), 1800);
  }

  function sample() {
    const t = createTournament({
      name: "Sample Cup",
      teams: sampleTeams(12).map((x) => ({ name: x.name })),
      config: { ...newDraft("single").config, thirdPlace: true },
      schedule: { enabled: true, pitches: 2, start: "10:00", slotMin: 45 },
    });
    persist((prev) => [t, ...prev]);
    setUrlTournament(t.id);
    setScreen({ name: "tournament", id: t.id });
  }

  const update = useCallback(
    (next: Tournament) => {
      persist((prev) => prev.map((x) => (x.id === next.id ? next : x)));
    },
    [persist],
  );

  async function share(t: Tournament) {
    const encoded = await encodeTournament(t);
    const u = new URL(window.location.href);
    u.search = "";
    u.searchParams.set("b", encoded);
    u.searchParams.set("view", "1");
    try {
      await navigator.clipboard.writeText(u.toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy share link", u.toString());
    }
  }

  function rerun(t: Tournament) {
    setDraft({
      format: t.config.format,
      name: `${t.name} (again)`,
      teams: t.teams.map((x, i) => ({ id: `r${i}`, name: x.name, rating: x.rating })),
      config: { ...t.config, seeding: "manual" },
      schedule: t.schedule,
    });
    setUrlTournament(null);
    setScreen({ name: "config" });
  }

  const themeToggle = (
    <IconButton onClick={toggle} aria-label={`Switch to ${mode === "dark" ? "light" : "dark"} mode`}>
      <Icon name={mode === "dark" ? "sun" : "moon"} size={18} stroke={2} />
    </IconButton>
  );

  function openTournament(id: string) {
    setUrlTournament(id);
    setScreen({ name: "tournament", id });
  }

  function deleteTournament(id: string) {
    persist((prev) => prev.filter((x) => x.id !== id));
  }

  function resumeDraft() {
    const saved = readDraft();
    if (saved) setDraft(saved);
    setScreen({ name: "config" });
  }

  function openLink(link: string) {
    try {
      const encoded = new URL(link).searchParams.get("b");
      if (!encoded) throw new Error("no data");
      void decodeTournament(encoded).then(showShared);
    } catch {
      setFailed(true);
    }
  }

  let body: React.ReactNode;
  if (loading) {
    body = (
      <Page>
        <Note role="status">Opening shared tournament…</Note>
      </Page>
    );
  } else if (failed && screen.name === "home") {
    body = (
      <Page>
        <Note tone="danger" role="alert" className="flex flex-wrap items-center gap-3">
          <span className="flex-1">
            <b>That link couldn’t be opened.</b> It may be incomplete or from an incompatible version.
          </span>
          <Button
            onClick={() => {
              setFailed(false);
              goHome();
            }}
          >
            Go to my tournaments
          </Button>
        </Note>
      </Page>
    );
  } else if (screen.name === "shared" && shared) {
    body = (
      <TournamentPage
        key={shared.id}
        t={shared}
        readOnly
        onBack={goHome}
        onUpdate={() => undefined}
        onShare={() => share(shared)}
        shareCopied={copied}
        onRerun={() => undefined}
        themeToggle={themeToggle}
      />
    );
  } else if (screen.name === "tournament") {
    const t = list.find((x) => x.id === screen.id);
    body = t ? (
      <TournamentPage
        key={t.id}
        t={t}
        readOnly={false}
        onBack={goHome}
        onUpdate={update}
        onShare={() => share(t)}
        shareCopied={copied}
        onRerun={() => rerun(t)}
        themeToggle={themeToggle}
      />
    ) : null;
  } else if (screen.name === "pick") {
    body = (
      <FormatPicker
        value={draft.format}
        onPick={(f) => setDraft(changeFormat(draft, f))}
        onNext={() => setScreen({ name: "config" })}
        onBack={goHome}
        themeToggle={themeToggle}
      />
    );
  } else if (screen.name === "config") {
    body = (
      <Configure
        draft={draft}
        setDraft={setDraft}
        onBackToFormat={() => setScreen({ name: "pick" })}
        onCreate={create}
        onSaveDraft={saveDraft}
        onCancel={goHome}
        draftSaved={draftSaved}
        themeToggle={themeToggle}
      />
    );
  } else {
    body = (
      <Home
        tournaments={list}
        drafts={hasDraft}
        onNew={startNew}
        onSample={sample}
        onOpen={openTournament}
        onDelete={deleteTournament}
        onResumeDraft={resumeDraft}
        onOpenLink={openLink}
        themeToggle={themeToggle}
      />
    );
  }

  return (
    <div className="flex min-h-svh flex-col bg-page font-sans text-sm leading-[1.4] text-fg">
      {body}
      <Analytics />
    </div>
  );
}
