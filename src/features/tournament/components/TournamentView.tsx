import { ChampionBanner } from "./ChampionBanner";

interface TournamentViewProps {
  name: string;
  champion: string | null;
  isViewerMode: boolean;
}

export function TournamentView({
  name,
  champion,
  isViewerMode,
}: TournamentViewProps) {
  return (
    <header className="tournament-view">
      <div className="tournament-view__row">
        <div className="tournament-view__main">
          <h1 className="tournament-title">{name}</h1>
          {isViewerMode ? (
            <span className="tournament-view__badge">View only</span>
          ) : null}
          <div className="tournament-hints">
            {isViewerMode ? null : (
              <span className="tournament-hint">Click to enter score</span>
            )}
            <span className="tournament-hint">Drag to pan</span>
            <span className="tournament-hint">Scroll to zoom</span>
          </div>
          {champion ? <ChampionBanner team={champion} /> : null}
        </div>
      </div>
    </header>
  );
}
