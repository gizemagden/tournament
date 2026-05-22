import { ChampionBanner } from "./ChampionBanner";
import { ThemeToggle } from "./ThemeToggle";
import type { ThemeMode } from "../types/theme";

interface TournamentViewProps {
  champion: string | null;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
}

export function TournamentView({
  champion,
  themeMode,
  onToggleTheme,
}: TournamentViewProps) {
  return (
    <header className="tournament-view">
      <div className="tournament-view__row">
        <div className="tournament-view__main">
          <h1 className="tournament-title">Best League</h1>
          <p className="tournament-hint">
            Click a team to advance · Drag to pan · Scroll to zoom
          </p>
          {champion ? <ChampionBanner team={champion} /> : null}
        </div>
        <ThemeToggle mode={themeMode} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
