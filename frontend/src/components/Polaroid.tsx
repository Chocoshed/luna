import type { CSSProperties } from 'react'
import { stableRotation } from '../lib/rotation'
import { useData } from '../lib/data'
import { uploadLabel, useUpload, type UploadState } from '../lib/upload'
import type { Photo, PlayerKey, Reaction, ReactionType } from '../lib/types'
import { REACTION_TYPES } from '../lib/types'
import { PlusIcon, ReactionIcon } from './Icons'

const rot = (deg: number) => ({ '--rot': `${deg}deg` }) as CSSProperties

/** Réaction la plus fréquente (à égalité : ordre cœur, étoile, rire, waouh). */
export function topReaction(reactions: Reaction[]): ReactionType | null {
  let best: ReactionType | null = null
  let bestCount = 0
  for (const { type } of REACTION_TYPES) {
    const n = reactions.filter((r) => r.type === type).length
    if (n > bestCount) {
      best = type
      bestCount = n
    }
  }
  return best
}

export function ReactionSticker({ reactions }: { reactions: Reaction[] }) {
  const top = topReaction(reactions)
  if (!top) return null
  const n = reactions.length
  return (
    <span className="stk" aria-label={`${n} réaction${n > 1 ? 's' : ''}`}>
      <ReactionIcon type={top} size={11} strokeWidth={3} />
      {n}
    </span>
  )
}

interface PolaroidProps {
  photo: Photo
  color: PlayerKey
  alt: string
  reactions?: Reaction[]
  size?: 'sm' | 'lg'
  onOpen?: () => void
}

export function Polaroid({ photo, color, alt, reactions, size = 'sm', onOpen }: PolaroidProps) {
  const { fileUrl } = useData()
  const src = fileUrl(photo, size === 'sm' ? '400x400' : '0x1200')
  const inner = (
    <span className={`pol-img ${color === 'lumi' ? 'bg-ls' : 'bg-ns'}`}>
      <img key={photo.image} src={src} alt={alt} loading="lazy" decoding="async" />
    </span>
  )
  return (
    <div className={`pol pol-${size}`} style={rot(stableRotation(photo.id))}>
      {onOpen ? (
        <button type="button" className="pol-btn" onClick={onOpen} aria-label={`Agrandir : ${alt}`}>
          {inner}
        </button>
      ) : (
        inner
      )}
      {reactions && <ReactionSticker reactions={reactions} />}
    </div>
  )
}

export function UploadingCell({ state, size = 'sm' }: { state: UploadState; size?: 'sm' | 'lg' }) {
  return (
    <div className={`todo todo-${size} uploading`} role="status">
      <span>{uploadLabel(state)}</span>
      <span className="bar" aria-hidden="true">
        <span style={{ width: `${Math.round((state.phase === 'preparation' ? 0.05 : state.ratio) * 100)}%` }} />
      </span>
    </div>
  )
}

/** Case « À faire » : cliquable dans sa propre colonne, grisée dans celle de l'autre. */
export function TodoCell({ poseId, mine, label, size = 'sm' }: { poseId: string; mine: boolean; label: string; size?: 'sm' | 'lg' }) {
  const { pickPhoto, uploads } = useUpload()
  const state = uploads[poseId]
  if (mine && state) return <UploadingCell state={state} size={size} />
  if (!mine) {
    return (
      <div className={`todo todo-${size} todo-other`} aria-label={`${label} : à faire`}>
        À faire
      </div>
    )
  }
  return (
    <button type="button" className={`todo todo-${size}`} onClick={() => pickPhoto(poseId)} aria-label={`${label} : ajouter ma photo`}>
      <PlusIcon />
      À faire
    </button>
  )
}
