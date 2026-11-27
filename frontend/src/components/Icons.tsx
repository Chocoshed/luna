import type { ReactNode, SVGProps } from 'react'
import type { ReactionType } from '../lib/types'
import type { TrophyId } from '../lib/trophies'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Icon({ size = 22, children, strokeWidth = 2.2, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  )
}

export const SunIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="4.5" />
    <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
  </Icon>
)
export const MoonIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
  </Icon>
)
export const TrophyIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
    <path d="M8 6H5a3 3 0 0 0 3 4" />
    <path d="M16 6h3a3 3 0 0 1-3 4" />
    <path d="M12 13v4" />
    <path d="M8 20h8" />
  </Icon>
)
export const BackIcon = (p: IconProps) => (
  <Icon strokeWidth={2.4} {...p}>
    <path d="M15 5l-7 7 7 7" />
  </Icon>
)
export const InfoIcon = (p: IconProps) => (
  <Icon size={20} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </Icon>
)
export const CloseIcon = (p: IconProps) => (
  <Icon size={16} strokeWidth={2.4} {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
)
export const PlusIcon = (p: IconProps) => (
  <Icon size={24} {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
)
export const PawIcon = ({ size = 20, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" {...p}>
    <ellipse cx="12" cy="16" rx="5" ry="4" />
    <circle cx="6" cy="10" r="2" />
    <circle cx="10" cy="6.5" r="2" />
    <circle cx="14" cy="6.5" r="2" />
    <circle cx="18" cy="10" r="2" />
  </svg>
)
export const AddReactionIcon = (p: IconProps) => (
  <Icon size={18} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01" />
  </Icon>
)
export const ShareIcon = (p: IconProps) => (
  <Icon size={18} {...p}>
    <path d="M12 15V3M7 8l5-5 5 5" />
    <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
  </Icon>
)
export const CameraIcon = (p: IconProps) => (
  <Icon size={18} {...p}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </Icon>
)
export const ImageIcon = (p: IconProps) => (
  <Icon size={18} {...p}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
    <circle cx="9" cy="10" r="1.8" />
    <path d="M20 16l-5-5-8 8.5" />
  </Icon>
)
export const OfflineIcon = (p: IconProps) => (
  <Icon size={18} {...p}>
    <path d="M3 3l18 18" />
    <path d="M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5-2.7M14.5 10.4A10 10 0 0 1 19 13M2 9.5a15 15 0 0 1 4.3-2.6M10.6 5.6A15 15 0 0 1 22 9.5" />
    <path d="M12 20h.01" />
  </Icon>
)

// --- Réactions --------------------------------------------------------------

export const REACTION_COLORS: Record<ReactionType, string> = {
  coeur: '#E5484D',
  etoile: '#E2A100',
  rire: '#2E9E5B',
  waouh: '#2F7FE0',
}

const REACTION_PATHS: Record<ReactionType, ReactNode> = {
  coeur: <path d="M19.5 12.6 12 20l-7.5-7.4A5 5 0 1 1 12 6a5 5 0 1 1 7.5 6.6z" />,
  etoile: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  rire: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M7.5 9.5l2 1-2 1M16.5 9.5l-2 1 2 1" />
      <path d="M7.5 14h9a4.5 4.5 0 0 1-9 0z" />
    </>
  ),
  waouh: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9h.01M15 9h.01" strokeWidth={3.4} />
      <ellipse cx="12" cy="15.5" rx="2.2" ry="2.6" />
    </>
  ),
}

export function ReactionIcon({ type, size = 16, strokeWidth = 2.8 }: { type: ReactionType; size?: number; strokeWidth?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={REACTION_COLORS[type]}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {REACTION_PATHS[type]}
    </svg>
  )
}

// --- Trophées ---------------------------------------------------------------

const TROPHY_PATHS: Record<TrophyId, ReactNode> = {
  'premier-clic': (
    <>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  duo: (
    <>
      <rect x="2.5" y="6" width="9" height="12" rx="1.5" transform="rotate(-6 7 12)" />
      <rect x="12.5" y="6" width="9" height="12" rx="1.5" transform="rotate(6 17 12)" />
    </>
  ),
  boulanger: (
    <>
      <path d="M4 17V11a8 6 0 0 1 16 0v6z" />
      <path d="M9 9l-1 3M13 8.5l-1 3M17 9.5l-1 3" />
    </>
  ),
  'chat-liquide': (
    <>
      <path d="M3 11h18" />
      <path d="M4.5 11a7.5 7.5 0 0 0 15 0" />
      <path d="M8 11V8l2 1.5h4L16 8v3" />
    </>
  ),
  acrobate: (
    <>
      <path d="M4 17c3-9 13-9 16 0" />
      <path d="M12 4v3M5.5 6.5l2 2M18.5 6.5l-2 2" />
    </>
  ),
  eclair: <path d="M13 2L5 13.5h6L10 22l8-11.5h-6z" />,
  'album-complet': (
    <>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H20v14H5.5A1.5 1.5 0 0 0 4 19.5z" />
      <path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3" />
      <path d="M9 11l2 2 4-4" />
    </>
  ),
  'coup-de-coeur': <path d="M19.5 12.6 12 20l-7.5-7.4A5 5 0 1 1 12 6a5 5 0 1 1 7.5 6.6z" />,
  jumeaux: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9h.01M15 9h.01" strokeWidth={3.4} />
      <ellipse cx="12" cy="15.5" rx="2.2" ry="2.6" />
    </>
  ),
}

export const TrophyBadgeIcon = ({ id, ...p }: IconProps & { id: TrophyId }) => (
  <Icon size={30} strokeWidth={2} {...p}>
    {TROPHY_PATHS[id]}
  </Icon>
)

/** Petite tête de chat des cartes de score. */
export function CatHead({ kind, color }: { kind: 'lumi' | 'navet'; color: string }) {
  return (
    <svg width="30" height="26" viewBox="0 0 30 26" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12L4 2l7 5h8l7-5-1 10" />
      <circle cx="15" cy="15" r="10" />
      {kind === 'lumi' ? <path d="M11 14h.01M19 14h.01" /> : <path d="M10 14q1.5-1.5 3 0M17 14q1.5-1.5 3 0" />}
      <path d="M13.5 18.5q1.5 1.2 3 0" />
    </svg>
  )
}
