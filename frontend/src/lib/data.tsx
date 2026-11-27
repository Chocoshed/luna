import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { RecordModel, RecordSubscription } from 'pocketbase'
import { pb } from './pb'
import type { Photo, Player, PlayerKey, Pose, Reaction } from './types'

interface Snapshot {
  players: Player[]
  poses: Pose[]
  photos: Photo[]
  reactions: Reaction[]
  fileToken: string
}

export interface DataState extends Snapshot {
  status: 'loading' | 'ready' | 'error'
  /** true quand on affiche un instantané faute de réseau. */
  stale: boolean
  byColor: Partial<Record<PlayerKey, Player>>
  reload: () => Promise<void>
  upsert: (collection: Collection, record: RecordModel) => void
  remove: (collection: Collection, id: string) => void
  fileUrl: (record: Pose | Photo, thumb?: string) => string
}

type Collection = 'poses' | 'photos' | 'reactions'

const SNAPSHOT_KEY = 'luna-snapshot'
const TOKEN_MAX_AGE = 24 * 60 * 60 * 1000 // le jeton serveur vaut 7 jours

const empty: Snapshot = { players: [], poses: [], photos: [], reactions: [], fileToken: '' }

function readSnapshot(): Snapshot | null {
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY)
    return raw ? { ...empty, ...JSON.parse(raw) } : null
  } catch {
    return null
  }
}

function writeSnapshot(s: Snapshot) {
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(s))
  } catch {
    // stockage plein ou indisponible : tant pis, ce n'est qu'un confort
  }
}

const sortPoses = (poses: Pose[]) => [...poses].sort((a, b) => a.order - b.order || a.created.localeCompare(b.created))

function applyUpsert<T extends { id: string }>(list: T[], record: T): T[] {
  const i = list.findIndex((r) => r.id === record.id)
  if (i === -1) return [...list, record]
  const next = list.slice()
  next[i] = record
  return next
}

const DataContext = createContext<DataState | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const [snap, setSnap] = useState<Snapshot>(() => readSnapshot() ?? empty)
  const [status, setStatus] = useState<DataState['status']>('loading')
  const [stale, setStale] = useState(false)
  const tokenAt = useRef(0)

  const refreshFileToken = useCallback(async (force = false) => {
    if (!force && Date.now() - tokenAt.current < TOKEN_MAX_AGE) return
    try {
      const fileToken = await pb.files.getToken()
      tokenAt.current = Date.now()
      setSnap((s) => ({ ...s, fileToken }))
    } catch {
      // hors connexion : on garde l'ancien jeton
    }
  }, [])

  const reload = useCallback(async () => {
    try {
      const [players, poses, photos, reactions, fileToken] = await Promise.all([
        pb.collection('players').getFullList<Player>({ fields: 'id,collectionId,collectionName,cat_name,color' }),
        pb.collection('poses').getFullList<Pose>({ sort: 'order,created' }),
        pb.collection('photos').getFullList<Photo>(),
        pb.collection('reactions').getFullList<Reaction>(),
        Date.now() - tokenAt.current < TOKEN_MAX_AGE ? Promise.resolve(null) : pb.files.getToken(),
      ])
      if (fileToken) tokenAt.current = Date.now()
      setSnap((s) => ({ players, poses: sortPoses(poses), photos, reactions, fileToken: fileToken ?? s.fileToken }))
      setStatus('ready')
      setStale(false)
    } catch {
      // Pas de réseau : l'album déjà chargé (ou l'instantané) reste consultable.
      setStale(true)
      setStatus((st) => (readSnapshot() || st === 'ready' ? 'ready' : 'error'))
    }
  }, [])

  // Instantané pour un démarrage hors connexion.
  useEffect(() => {
    if (status === 'ready' && !stale) writeSnapshot(snap)
  }, [snap, status, stale])

  const upsert = useCallback((collection: Collection, record: RecordModel) => {
    setSnap((s) => {
      if (collection === 'poses') return { ...s, poses: sortPoses(applyUpsert(s.poses, record as unknown as Pose)) }
      if (collection === 'photos') return { ...s, photos: applyUpsert(s.photos, record as unknown as Photo) }
      return { ...s, reactions: applyUpsert(s.reactions, record as unknown as Reaction) }
    })
  }, [])

  const remove = useCallback((collection: Collection, id: string) => {
    setSnap((s) => {
      if (collection === 'poses') {
        // La suppression en cascade côté serveur : on l'imite tout de suite.
        const photos = s.photos.filter((ph) => ph.pose !== id)
        const photoIds = new Set(photos.map((ph) => ph.id))
        return { ...s, poses: s.poses.filter((p) => p.id !== id), photos, reactions: s.reactions.filter((r) => photoIds.has(r.photo)) }
      }
      if (collection === 'photos') {
        return { ...s, photos: s.photos.filter((p) => p.id !== id), reactions: s.reactions.filter((r) => r.photo !== id) }
      }
      return { ...s, reactions: s.reactions.filter((r) => r.id !== id) }
    })
  }, [])

  useEffect(() => {
    let cancelled = false
    const unsubs: Array<() => Promise<void>> = []
    let connectedOnce = false

    // Session : on la prolonge à chaque ouverture (et on vérifie qu'elle est encore valable).
    pb.collection('players')
      .authRefresh()
      .catch((err) => {
        if (err?.status === 401 || err?.status === 403) pb.authStore.clear()
      })

    reload()

    const handler = (collection: Collection) => (e: RecordSubscription<RecordModel>) => {
      if (e.action === 'delete') remove(collection, e.record.id)
      else upsert(collection, e.record)
    }

    ;(async () => {
      try {
        for (const c of ['poses', 'photos', 'reactions'] as const) {
          const unsub = await pb.collection(c).subscribe('*', handler(c))
          if (cancelled) await unsub()
          else unsubs.push(unsub)
        }
        // Après une coupure, le SDK se reconnecte : on recharge ce qu'on a pu manquer.
        const unsub = await pb.realtime.subscribe('PB_CONNECT', () => {
          if (connectedOnce) reload()
          connectedOnce = true
        })
        if (cancelled) await unsub()
        else unsubs.push(unsub)
      } catch {
        // pas de temps réel hors connexion ; on rechargera au retour du réseau
      }
    })()

    const onOnline = () => reload()
    // Au retour sur l'appli, on resynchronise : une connexion temps réel peut
    // être restée « fantôme » (changement de réseau, serveur redémarré).
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      refreshFileToken()
      reload()
    }
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      cancelled = true
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
      for (const unsub of unsubs) unsub().catch(() => {})
    }
  }, [reload, upsert, remove, refreshFileToken])

  const fileUrl = useCallback(
    (record: Pose | Photo, thumb?: string) =>
      record.image ? pb.files.getURL(record, record.image, { token: snap.fileToken, ...(thumb ? { thumb } : {}) }) : '',
    [snap.fileToken],
  )

  const value = useMemo<DataState>(() => {
    const byColor: DataState['byColor'] = {}
    for (const p of snap.players) byColor[p.color] = p
    return { ...snap, status, stale, byColor, reload, upsert, remove, fileUrl }
  }, [snap, status, stale, reload, upsert, remove, fileUrl])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData(): DataState {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData hors de DataProvider')
  return ctx
}
