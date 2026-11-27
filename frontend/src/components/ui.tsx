import { Link } from 'react-router-dom'
import { useTheme } from '../lib/theme'
import { useOnline } from '../lib/online'
import { BackIcon, MoonIcon, OfflineIcon, SunIcon } from './Icons'

export function ThemeButton() {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  return (
    <button type="button" className="rbtn" onClick={toggle} aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}>
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}

export function BackLink({ to = '/', label = "Retour à l'album" }: { to?: string; label?: string }) {
  return (
    <Link className="rbtn" to={to} aria-label={label}>
      <BackIcon />
    </Link>
  )
}

/** Petites étoiles décoratives en fond. */
export function Deco() {
  return (
    <svg className="deco" viewBox="0 0 390 844" preserveAspectRatio="xMidYMin slice" aria-hidden="true" fill="currentColor">
      <path d="M330 120l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" />
      <path d="M28 300l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
      <path d="M362 470l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
      <path d="M40 690l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" />
      <circle cx="200" cy="40" r="3" />
      <circle cx="370" cy="640" r="3" />
      <circle cx="18" cy="160" r="2.5" />
    </svg>
  )
}

export function OfflineBanner() {
  const online = useOnline()
  if (online) return null
  return (
    <div className="offline" role="status">
      <OfflineIcon /> Hors connexion
    </div>
  )
}
