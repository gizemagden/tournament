import { useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import { AppBar } from "@/features/tournament/components/AppBar";
import { BracketCanvas } from "@/features/tournament/components/BracketCanvas";
import { BracketSetup } from "@/features/tournament/components/BracketSetup";
import { TournamentView } from "@/features/tournament/components/TournamentView";
import type { BracketDefinition } from "@/features/tournament/types/bracket";
import { useTheme } from "@/features/tournament/hooks/useTheme";
import "./App.css";

export default function App() {
  const { mode: themeMode, toggle: toggleTheme } = useTheme();
  const [bracket, setBracket] = useState<BracketDefinition | null>(null);
  const [champion, setChampion] = useState<string | null>(null);

  function handleSetupComplete(nextBracket: BracketDefinition) {
    setBracket(nextBracket);
    setChampion(null);
  }

  return (
    <div className="tournament-shell">
      <AppBar themeMode={themeMode} onToggleTheme={toggleTheme} />
      {!bracket ? (
        <BracketSetup onComplete={handleSetupComplete} />
      ) : (
        <>
          <TournamentView name={bracket.name} champion={champion} />
          <BracketCanvas
            bracket={bracket}
            themeMode={themeMode}
            onChampion={setChampion}
          />
        </>
      )}
      <Analytics />
    </div>
  );
}
