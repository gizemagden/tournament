import type { ThemeMode } from '../types/theme'

interface ThemeToggleProps {
  mode: ThemeMode
  onToggle: () => void
}

export function ThemeToggle({ mode, onToggle }: ThemeToggleProps) {
  const next = mode === 'dark' ? 'light' : 'dark'
  const icon = mode === 'dark' ? '☀' : '☾'

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={onToggle}
      aria-label={`Switch to ${next} mode`}
    >
      <span aria-hidden>{icon}</span>
      {mode === 'dark' ? 'Light' : 'Dark'}
    </button>
  )
}
