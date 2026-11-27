import { parsePbDate, type Photo, type Pose, type Reaction } from './types'

export type TrophyId =
  | 'premier-clic'
  | 'duo'
  | 'boulanger'
  | 'chat-liquide'
  | 'acrobate'
  | 'eclair'
  | 'album-complet'
  | 'coup-de-coeur'
  | 'jumeaux'

export interface TrophyDef {
  id: TrophyId
  title: string
  condition: string
}

export const TROPHIES: TrophyDef[] = [
  { id: 'premier-clic', title: 'Premier clic', condition: 'Poster sa première photo.' },
  { id: 'duo', title: 'Duo', condition: 'Une première ligne avec les deux photos (trophée commun).' },
  { id: 'boulanger', title: 'Boulanger', condition: 'Une photo de la pose « Le pain ».' },
  { id: 'chat-liquide', title: 'Chat liquide', condition: 'Une photo de la pose « Le chat liquide ».' },
  { id: 'acrobate', title: 'Acrobate', condition: 'Une photo pour toutes les poses difficiles.' },
  { id: 'eclair', title: "Rapide comme l'éclair", condition: '5 photos postées en moins de 24 h.' },
  { id: 'album-complet', title: 'Album complet', condition: 'Une photo pour chaque pose.' },
  { id: 'coup-de-coeur', title: 'Coup de cœur', condition: 'Une photo qui a reçu au moins 3 réactions.' },
  { id: 'jumeaux', title: 'Jumeaux', condition: "Une photo qui a reçu « waouh » de l'autre joueuse." },
]

export interface TrophyData {
  poses: Pose[]
  photos: Photo[]
  reactions: Reaction[]
}

const DAY = 24 * 60 * 60 * 1000

function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

/** Une pose « spéciale » est reconnue par son croquis intégré ou par son nom. */
function isPose(pose: Pose, key: string, name: string): boolean {
  return pose.sketch_key === key || normalize(pose.name) === normalize(name)
}

/** Calcule, sans rien stocker, les trophées débloqués par une joueuse. */
export function computeTrophies(data: TrophyData, playerId: string, otherId: string): Record<TrophyId, boolean> {
  const { poses, reactions } = data
  const poseIds = new Set(poses.map((p) => p.id))
  // On ne compte que les photos des poses qui existent encore.
  const photos = data.photos.filter((ph) => poseIds.has(ph.pose))
  const mine = photos.filter((ph) => ph.player === playerId)
  const minePoses = new Set(mine.map((ph) => ph.pose))
  const hasPhotoFor = (pred: (p: Pose) => boolean) => poses.some((p) => pred(p) && minePoses.has(p.id))
  const reactionsOf = (photoId: string) => reactions.filter((r) => r.photo === photoId)

  const hard = poses.filter((p) => p.difficulty === 'difficile')

  const times = mine.map((ph) => parsePbDate(ph.updated || ph.created)).sort((a, b) => a - b)
  let eclair = false
  for (let i = 0; i + 4 < times.length; i++) {
    if (times[i + 4] - times[i] < DAY) {
      eclair = true
      break
    }
  }

  const byPose = new Map<string, Set<string>>()
  for (const ph of photos) {
    if (!byPose.has(ph.pose)) byPose.set(ph.pose, new Set())
    byPose.get(ph.pose)!.add(ph.player)
  }
  const duo = [...byPose.values()].some((players) => players.has(playerId) && players.has(otherId))

  return {
    'premier-clic': mine.length > 0,
    duo,
    boulanger: hasPhotoFor((p) => isPose(p, 'pain', 'Le pain')),
    'chat-liquide': hasPhotoFor((p) => isPose(p, 'liquide', 'Le chat liquide')),
    acrobate: hard.length > 0 && hard.every((p) => minePoses.has(p.id)),
    eclair,
    'album-complet': poses.length > 0 && poses.every((p) => minePoses.has(p.id)),
    'coup-de-coeur': mine.some((ph) => reactionsOf(ph.id).length >= 3),
    jumeaux: mine.some((ph) => reactionsOf(ph.id).some((r) => r.type === 'waouh' && r.player === otherId)),
  }
}
