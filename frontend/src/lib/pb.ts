import PocketBase from 'pocketbase'
import type { Player } from './types'

// Même origine en production (pb_public) comme en dev (proxy Vite).
export const pb = new PocketBase('/')
pb.autoCancellation(false)

export function currentPlayer(): Player | null {
  const record = pb.authStore.record
  if (!pb.authStore.isValid || !record || record.collectionName !== 'players') return null
  return record as unknown as Player
}
