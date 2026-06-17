import { ChampionBanner } from "./ChampionBanner";

interface TournamentViewProps {
  name: string;
  champion: string | null;
}

export function TournamentView({ name, champion }: TournamentViewProps) {
  return (
    <header className="tournament-view">
      <div className="tournament-view__row">
        <div className="tournament-view__main">
          <h1 className="tournament-title">{name}</h1>
          <div className="tournament-hints">
            <span className="tournament-hint">Click to advance</span>
            <span className="tournament-hint">Drag to pan</span>
            <span className="tournament-hint">Scroll to zoom</span>
          </div>
          {champion ? <ChampionBanner team={champion} /> : null}
        </div>
      </div>
    </header>
  );
}
