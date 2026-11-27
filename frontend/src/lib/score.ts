import type { Photo, Pose } from './types'

export interface Score {
  done: number
  total: number
}

/** 1 photo = 1 point, sur le total des poses existantes. */
export function scoreFor(poses: Pose[], photos: Photo[], playerId: string): Score {
  const poseIds = new Set(poses.map((p) => p.id))
  const done = new Set(photos.filter((ph) => ph.player === playerId && poseIds.has(ph.pose)).map((ph) => ph.pose)).size
  return { done, total: poses.length }
}
