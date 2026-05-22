interface ChampionBannerProps {
  team: string
}

export function ChampionBanner({ team }: ChampionBannerProps) {
  return (
    <div className="champion-banner" role="status">
      <span className="champion-banner__icon" aria-hidden>
        🏆
      </span>
      <span className="champion-banner__label">Champion</span>
      <span className="champion-banner__team">{team}</span>
    </div>
  )
}
