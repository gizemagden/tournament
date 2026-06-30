import { useRef, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import { AppBar } from "@/features/tournament/components/AppBar";
import { BracketCanvas } from "@/features/tournament/components/BracketCanvas";
import { BracketSetup } from "@/features/tournament/components/BracketSetup";
import { TournamentView } from "@/features/tournament/components/TournamentView";
import type { BracketDefinition } from "@/features/tournament/types/bracket";
import { useTheme } from "@/features/tournament/hooks/useTheme";
import "./App.css";

const BRACKET_PARAM = "b";
const VIEW_PARAM = "view";

interface UrlState {
  bracket: BracketDefinition | null;
  viewerMode: boolean;
}

function toBase64Url(value: string): string {
  return btoa(value)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(value: string): string {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padLength = (4 - (normalized.length % 4)) % 4;
  return atob(normalized + "=".repeat(padLength));
}

function encodeBracketState(bracket: BracketDefinition): string {
  const json = JSON.stringify(bracket);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return toBase64Url(binary);
}

function decodeBracketState(value: string | null): BracketDefinition | null {
  if (!value) return null;

  try {
    const binary = fromBase64Url(value);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as BracketDefinition;
  } catch {
    return null;
  }
}

function readUrlState(): UrlState {
  if (typeof window === "undefined") {
    return { bracket: null, viewerMode: false };
  }

  const url = new URL(window.location.href);
  return {
    bracket: decodeBracketState(url.searchParams.get(BRACKET_PARAM)),
    viewerMode: url.searchParams.get(VIEW_PARAM) === "1",
  };
}

function replaceSearchParams(update: (url: URL) => void): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  update(url);
  window.history.replaceState({}, "", url.toString());
}

function cloneBracket(bracket: BracketDefinition): BracketDefinition {
  return JSON.parse(JSON.stringify(bracket)) as BracketDefinition;
}

export default function App() {
  const initialUrlState = readUrlState();
  const { mode: themeMode, toggle: toggleTheme } = useTheme();
  const [bracket, setBracket] = useState<BracketDefinition | null>(
    initialUrlState.bracket,
  );
  const [isViewerMode, setIsViewerMode] = useState(initialUrlState.viewerMode);
  const [champion, setChampion] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const liveBracketRef = useRef<BracketDefinition | null>(
    initialUrlState.bracket,
  );

  function handleSetupComplete(nextBracket: BracketDefinition) {
    setBracket(nextBracket);
    liveBracketRef.current = nextBracket;
    setIsViewerMode(false);
    setChampion(null);
    replaceSearchParams((url) => {
      url.searchParams.delete(BRACKET_PARAM);
      url.searchParams.delete(VIEW_PARAM);
    });
  }

  async function handleShare(): Promise<void> {
    const currentBracket = liveBracketRef.current ?? bracket;
    if (!currentBracket || typeof window === "undefined") return;

    const url = new URL(window.location.href);
    url.searchParams.set(BRACKET_PARAM, encodeBracketState(currentBracket));
    url.searchParams.set(VIEW_PARAM, "1");
    const shareUrl = url.toString();

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 1800);
    } catch {
      window.prompt("Copy share link", shareUrl);
    }
  }

  function handleBracketChange(nextBracket: BracketDefinition): void {
    liveBracketRef.current = cloneBracket(nextBracket);
  }

  return (
    <div className="tournament-shell">
      <AppBar
        themeMode={themeMode}
        onToggleTheme={toggleTheme}
        isViewerMode={isViewerMode}
        shareCopied={shareCopied}
        onShare={handleShare}
      />
      {!bracket ? (
        <BracketSetup onComplete={handleSetupComplete} />
      ) : (
        <>
          <TournamentView
            name={bracket.name}
            champion={champion}
            isViewerMode={isViewerMode}
          />
          <BracketCanvas
            bracket={bracket}
            themeMode={themeMode}
            onChampion={setChampion}
            onBracketChange={handleBracketChange}
            readOnly={isViewerMode}
          />
        </>
      )}
      <Analytics />
    </div>
  );
}
