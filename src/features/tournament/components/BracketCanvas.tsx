import { useRef } from "react";
import type { BracketDefinition } from "../types/bracket";
import type { ThemeMode } from "../types/theme";
import { useTournamentEngine } from "../hooks/useTournamentEngine";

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

  useTournamentEngine(hostRef, bracket, {
    themeMode,
    onChampion,
    onBracketChange,
    readOnly,
  });

  return <div ref={hostRef} className="tournament-canvas-host" />;
}
