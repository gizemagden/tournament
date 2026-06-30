import { ThemeToggle } from "./ThemeToggle";
import type { ThemeMode } from "../types/theme";

interface AppBarProps {
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  isViewerMode: boolean;
  shareCopied: boolean;
  onShare: () => void;
}

export function AppBar({
  themeMode,
  onToggleTheme,
  isViewerMode,
  shareCopied,
  onShare,
}: AppBarProps) {
  return (
    <header className="app-bar">
      <div className="app-bar__brand">
        <span className="app-bar__logo" aria-hidden>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect width="24" height="24" rx="6" fill="url(#logo-grad)" />
            <path
              d="M6 8h5v2H8v1h3v2H6V8zm7 0h5v5h-2v-1h-3V8zm-7 7h5v2H8v1h3v2H6v-5zm7 0h5v5h-5v-2h3v-1h-3v-2z"
              fill="white"
              fillOpacity="0.95"
            />
            <defs>
              <linearGradient id="logo-grad" x1="0" y1="0" x2="24" y2="24">
                <stop stopColor="#6366F1" />
                <stop offset="1" stopColor="#06B6D4" />
              </linearGradient>
            </defs>
          </svg>
        </span>
        <div className="app-bar__titles">
          <span className="app-bar__name">Bracket Studio</span>
          <span className="app-bar__tagline">
            Tournament brackets, simplified
          </span>
        </div>
      </div>
      <div className="app-bar__actions">
        {!isViewerMode ? (
          <button type="button" className="app-bar__share" onClick={onShare}>
            {shareCopied ? "Copied" : "Share"}
          </button>
        ) : null}
        <ThemeToggle mode={themeMode} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
