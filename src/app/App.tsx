import { useState } from "react";
import { BracketCanvas } from "@/features/tournament/components/BracketCanvas";
import { TournamentView } from "@/features/tournament/components/TournamentView";
import { LEAGUE_BRACKET } from "@/features/tournament/data/bracketData";
import { useTheme } from "@/features/tournament/hooks/useTheme";
import "./App.css";

export default function App() {
  const { mode: themeMode, toggle: toggleTheme } = useTheme();
  const [champion, setChampion] = useState<string | null>(null);

  return (
    <div className="tournament-shell">
      <TournamentView
        champion={champion}
        themeMode={themeMode}
        onToggleTheme={toggleTheme}
      />
      <BracketCanvas
        bracket={LEAGUE_BRACKET}
        themeMode={themeMode}
        onChampion={setChampion}
      />
    </div>
  );
}
