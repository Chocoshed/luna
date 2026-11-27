// Notifications Web Push : abonnement de cet appareil et préférences.
// La demande d'autorisation doit partir d'un geste de l'utilisatrice (un clic).

import { pb, currentPlayer } from './pb'

export interface PushPrefs {
  notify_photos: boolean
  notify_reactions: boolean
  notify_poses: boolean
}

export interface PushRecord extends PushPrefs {
  id: string
  player: string
  endpoint: string
}

export const DEFAULT_PREFS: PushPrefs = { notify_photos: true, notify_reactions: true, notify_poses: true }

export type PushStatus = 'unsupported' | 'denied' | 'off' | 'on'

export function pushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const b64 = (value + '='.repeat((4 - (value.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(b64)
  const out = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

function bytesToBase64Url(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

async function registration() {
  return navigator.serviceWorker.ready
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null
  return (await registration()).pushManager.getSubscription()
}

export async function pushStatus(): Promise<PushStatus> {
  if (!pushSupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  return (await currentSubscription()) ? 'on' : 'off'
}

/** Enregistrement PocketBase de cet appareil (créé s'il manque, ex. après un nettoyage serveur). */
async function saveSubscription(sub: PushSubscription, prefs?: PushPrefs): Promise<PushRecord> {
  const me = currentPlayer()
  if (!me) throw new Error('Session expirée : rouvre ton lien privé.')
  const json = sub.toJSON()
  const existing = await pb
    .collection('push_subscriptions')
    .getFirstListItem<PushRecord>(pb.filter('endpoint = {:endpoint}', { endpoint: sub.endpoint }))
    .catch(() => null)
  if (existing) return existing
  return pb.collection('push_subscriptions').create<PushRecord>({
    player: me.id,
    endpoint: sub.endpoint,
    keys: json.keys,
    ...(prefs ?? DEFAULT_PREFS),
  })
}

export type EnableStep = 'autorisation' | 'serveur' | 'abonnement' | 'enregistrement'

export const STEP_LABEL: Record<EnableStep, string> = {
  autorisation: 'Autorisation…',
  serveur: 'Connexion au serveur…',
  abonnement: 'Abonnement du téléphone…',
  enregistrement: 'Enregistrement…',
}

/** Rejette si la promesse ne se termine pas à temps (certaines étapes peuvent rester bloquées sur Android). */
function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (err) => {
        clearTimeout(timer)
        reject(err)
      },
    )
  })
}

/** Demande l'autorisation, abonne l'appareil et l'enregistre côté serveur. */
export async function enablePush(onStep: (step: EnableStep) => void = () => {}): Promise<PushRecord> {
  if (!pushSupported()) throw new Error("Ce navigateur ne gère pas les notifications. Ouvre LuNa dans Chrome, Firefox ou Samsung Internet.")

  onStep('autorisation')
  const permission =
    Notification.permission === 'granted'
      ? 'granted'
      : await withTimeout(
          Notification.requestPermission(),
          45_000,
          "La demande d'autorisation ne s'est pas affichée. Ouvre LuNa dans le navigateur, touche le cadenas à côté de l'adresse → Autorisations → Notifications → Autoriser, puis réessaie.",
        )
  if (permission !== 'granted') {
    throw new Error(
      permission === 'denied'
        ? 'Notifications bloquées. Autorise-les dans les réglages du navigateur pour ce site, puis réessaie.'
        : 'Autorisation non accordée.',
    )
  }

  onStep('serveur')
  const { publicKey } = await withTimeout(
    pb.send<{ publicKey: string }>('/api/luna/vapid', { method: 'GET' }),
    15_000,
    'Serveur injoignable, réessaie plus tard.',
  ).catch((err) => {
    throw new Error(err?.status === 503 ? 'Les notifications ne sont pas encore configurées sur le serveur.' : 'Serveur injoignable, réessaie plus tard.')
  })
  const reg = await withTimeout(
    registration(),
    10_000,
    "Le service worker de LuNa n'est pas actif. Ferme complètement l'appli (balaye-la des applis récentes), rouvre-la et réessaie.",
  )

  onStep('abonnement')
  let sub = await reg.pushManager.getSubscription()
  // Abonnement fait avec une autre clé (serveur reconfiguré) : on le refait.
  const key = sub?.options.applicationServerKey
  if (sub && key && bytesToBase64Url(key) !== publicKey) {
    await sub.unsubscribe()
    sub = null
  }
  sub ??= await withTimeout(
    reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(publicKey) }),
    25_000,
    "Le téléphone ne répond pas à l'abonnement (service de notifications de Google). Vérifie que les Services Google Play sont à jour et que le navigateur n'est pas restreint dans Paramètres → Batterie, puis réessaie.",
  ).catch((err) => {
    if (err instanceof DOMException) throw new Error(`Abonnement refusé par le navigateur (${err.name} : ${err.message}).`)
    throw err
  })

  onStep('enregistrement')
  return saveSubscription(sub)
}

export async function disablePush(): Promise<void> {
  const sub = await currentSubscription()
  if (!sub) return
  const record = await pb
    .collection('push_subscriptions')
    .getFirstListItem<PushRecord>(pb.filter('endpoint = {:endpoint}', { endpoint: sub.endpoint }))
    .catch(() => null)
  if (record) await pb.collection('push_subscriptions').delete(record.id)
  await sub.unsubscribe()
}

/** Abonnement de cet appareil côté serveur (recréé s'il a disparu). */
export async function myPushRecord(): Promise<PushRecord | null> {
  const sub = await currentSubscription()
  if (!sub || Notification.permission !== 'granted') return null
  return saveSubscription(sub)
}

export async function updatePrefs(id: string, prefs: Partial<PushPrefs>): Promise<PushRecord> {
  return pb.collection('push_subscriptions').update<PushRecord>(id, prefs)
}
