import { useRef, useState } from "react";
import type { BracketDefinition } from "../types/bracket";
import type { ScoreRequest } from "../types/engine";
import type { ThemeMode } from "../types/theme";
import { useTournamentEngine } from "../hooks/useTournamentEngine";
import { ScoreInputDialog } from "./ScoreInputDialog";

interface BracketCanvasProps {
  bracket: BracketDefinition;
  themeMode: ThemeMode;
  onChampion?: (team: string) => void;
  onBracketChange?: (bracket: BracketDefinition) => void;
  readOnly?: boolean;
}

export function BracketCanvas({
  bracket,
  themeMode,
  onChampion,
  onBracketChange,
  readOnly,
}: BracketCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [pendingScore, setPendingScore] = useState<ScoreRequest | null>(null);

  const { submitScore } = useTournamentEngine(hostRef, bracket, {
    themeMode,
    onChampion,
    onBracketChange,
    onRequestScore: setPendingScore,
    readOnly,
  });

  function handleConfirm(scoreA: number, scoreB: number) {
    if (!pendingScore) return;
    submitScore(pendingScore.roundIdx, pendingScore.matchIdx, scoreA, scoreB);
    setPendingScore(null);
  }

  return (
    <>
      <div ref={hostRef} className="tournament-canvas-host" />
      {pendingScore ? (
        <ScoreInputDialog
          request={pendingScore}
          onConfirm={handleConfirm}
          onCancel={() => setPendingScore(null)}
        />
      ) : null}
    </>
  );
}
