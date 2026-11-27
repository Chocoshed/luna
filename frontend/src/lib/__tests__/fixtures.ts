import type { Difficulty, Photo, Pose, Reaction, ReactionType } from '../types'

const base = { collectionId: 'c', collectionName: 'x' }

export function pose(id: string, opts: Partial<Pose> & { difficulty?: Difficulty } = {}): Pose {
  return {
    ...base,
    id,
    name: opts.name ?? `Pose ${id}`,
    description: 'desc',
    difficulty: opts.difficulty ?? 'facile',
    order: opts.order ?? 1,
    sketch_key: opts.sketch_key ?? '',
    image: '',
    created_by: '',
    created: '2026-01-01 00:00:00.000Z',
    updated: '2026-01-01 00:00:00.000Z',
  }
}

export function photo(id: string, poseId: string, player: string, at = '2026-01-01 12:00:00.000Z'): Photo {
  return { ...base, id, pose: poseId, player, image: 'a.webp', created: at, updated: at }
}

let n = 0
export function reaction(photoId: string, player: string, type: ReactionType): Reaction {
  return { ...base, id: `r${n++}`, photo: photoId, player, type, created: '2026-01-01 00:00:00.000Z' }
}

export const LUMI = 'lumi_id'
export const NAVET = 'navet_id'
