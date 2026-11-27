export type PlayerKey = 'lumi' | 'navet'
export type Difficulty = 'facile' | 'moyen' | 'difficile'
export type ReactionType = 'coeur' | 'etoile' | 'rire' | 'waouh' | 'pouce_bas'

interface BaseRecord {
  id: string
  collectionId: string
  collectionName: string
}

export interface Player extends BaseRecord {
  cat_name: string
  color: PlayerKey
}

export interface Pose extends BaseRecord {
  name: string
  description: string
  difficulty: Difficulty
  order: number
  sketch_key: string
  image: string
  created_by: string
  created: string
  updated: string
}

export interface Photo extends BaseRecord {
  pose: string
  player: string
  image: string
  created: string
  updated: string
}

export interface Reaction extends BaseRecord {
  photo: string
  player: string
  type: ReactionType
  created: string
}

export const DIFFICULTIES: { value: Difficulty; label: string }[] = [
  { value: 'facile', label: 'Facile' },
  { value: 'moyen', label: 'Moyen' },
  { value: 'difficile', label: 'Difficile' },
]

export const REACTION_TYPES: { type: ReactionType; label: string }[] = [
  { type: 'coeur', label: 'Cœur' },
  { type: 'etoile', label: 'Étoile' },
  { type: 'rire', label: 'Rire' },
  { type: 'waouh', label: 'Waouh' },
  { type: 'pouce_bas', label: 'Pouce en bas' },
]

/** PocketBase renvoie « 2026-11-27 16:20:39.123Z » : on le rend lisible par Date. */
export function parsePbDate(value: string): number {
  return Date.parse(value.replace(' ', 'T'))
}
