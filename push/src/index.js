// Service de notifications de LuNa.
// Il s'abonne au temps réel de PocketBase (photos, réactions, poses) avec un
// compte technique en lecture seule, et envoie des notifications Web Push à
// l'autre joueuse. Aucune notification pour ses propres actions.

import PocketBase from 'pocketbase'
import * as webpush from 'web-push'
import { EventSource } from 'eventsource'
import { Grouper } from './grouper.js'
import { photoMessage, poseMessage, reactionsMessage } from './messages.js'

// Node n'a pas d'EventSource natif : le SDK PocketBase en a besoin pour le temps réel.
globalThis.EventSource ??= EventSource

const config = {
  pbUrl: process.env.PB_URL || 'http://luna:8090',
  email: process.env.NOTIFIER_EMAIL,
  password: process.env.NOTIFIER_PASSWORD,
  vapidPublic: process.env.VAPID_PUBLIC_KEY,
  vapidPrivate: process.env.VAPID_PRIVATE_KEY,
  vapidSubject: process.env.VAPID_SUBJECT || 'mailto:luna@example.invalid',
  groupDelayMs: Number(process.env.REACTION_GROUP_DELAY_MS || 30_000),
  groupMaxWaitMs: Number(process.env.REACTION_GROUP_MAX_WAIT_MS || 120_000),
  dryRun: process.env.DRY_RUN === '1',
}

const log = (...args) => console.log(new Date().toISOString(), ...args)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const pb = new PocketBase(config.pbUrl)
pb.autoCancellation(false)

const PREF = { photos: 'notify_photos', reactions: 'notify_reactions', poses: 'notify_poses' }

/** id → nom du chat ; deux joueuses seulement. */
const players = new Map()

async function loadPlayers() {
  const list = await pb.collection('players').getFullList({ fields: 'id,cat_name' })
  players.clear()
  for (const p of list) players.set(p.id, p.cat_name)
}

async function nameOf(playerId) {
  if (!players.has(playerId)) await loadPlayers()
  return players.get(playerId) ?? "L'autre joueuse"
}

async function othersOf(playerId) {
  if (!players.has(playerId)) await loadPlayers()
  return [...players.keys()].filter((id) => id !== playerId)
}

const getOne = (collection, id) => pb.collection(collection).getOne(id).catch(() => null)

/** Envoie un message à tous les appareils de la joueuse qui ont activé ce type de notification. */
async function notify(playerId, kind, message) {
  const subs = await pb.collection('push_subscriptions').getFullList({
    filter: pb.filter(`player = {:player} && ${PREF[kind]} = true`, { player: playerId }),
  })
  if (!subs.length) return
  const payload = JSON.stringify(message)
  if (config.dryRun) {
    log(`[essai] ${kind} → ${await nameOf(playerId)} (${subs.length} appareil(s)) :`, payload)
    return
  }
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, payload, {
          TTL: 24 * 3600,
          urgency: 'normal',
        })
        log(`${kind} envoyée à ${await nameOf(playerId)}`)
      } catch (err) {
        if (err.statusCode === 404 || err.statusCode === 410) {
          // L'appareil s'est désabonné ou l'abonnement a expiré : on le retire.
          await pb.collection('push_subscriptions').delete(sub.id).catch(() => {})
          log('Abonnement expiré supprimé')
        } else {
          log(`Échec d'envoi (${err.statusCode ?? err.message})`, String(err.body ?? '').slice(0, 200))
        }
      }
    }),
  )
}

// --- Réactions regroupées --------------------------------------------------

const reactions = new Grouper({
  delayMs: config.groupDelayMs,
  maxWaitMs: config.groupMaxWaitMs,
  onFlush: (ownerId, items) => {
    nameOf(items[0].author)
      .then((author) => notify(ownerId, 'reactions', reactionsMessage({ author, items })))
      .catch((err) => log('Notification de réactions impossible :', err.message))
  },
})

// --- Événements du temps réel ------------------------------------------------

async function onPhoto({ action, record }) {
  if (action === 'delete') return
  const pose = await getOne('poses', record.pose)
  if (!pose) return
  const author = await nameOf(record.player)
  for (const target of await othersOf(record.player)) {
    await notify(target, 'photos', photoMessage({ author, pose, replaced: action === 'update' }))
  }
}

// Réactions retirées récemment : la création, traitée en asynchrone, peut finir
// après l'événement de suppression ; on ne doit alors pas l'ajouter au groupe.
const removedReactions = new Set()

async function onReaction({ action, record }) {
  if (action === 'delete') {
    reactions.remove(record.id)
    removedReactions.add(record.id)
    setTimeout(() => removedReactions.delete(record.id), 5 * 60 * 1000).unref()
    return
  }
  if (action !== 'create') return
  const photo = await getOne('photos', record.photo)
  if (!photo || photo.player === record.player) return
  const pose = await getOne('poses', photo.pose)
  if (!pose || removedReactions.has(record.id)) return
  reactions.add(photo.player, {
    id: record.id,
    type: record.type,
    author: record.player,
    photoId: photo.id,
    poseId: pose.id,
    poseName: pose.name,
  })
}

async function onPose({ action, record }) {
  if (action !== 'create') return
  const targets = record.created_by ? await othersOf(record.created_by) : [...players.keys()]
  const author = record.created_by ? await nameOf(record.created_by) : ''
  for (const target of targets) await notify(target, 'poses', poseMessage({ author, pose: record }))
}

const safe = (name, handler) => (event) =>
  handler(event).catch((err) => log(`Erreur (${name}) :`, err?.message ?? err))

// --- Démarrage -----------------------------------------------------------------

async function login() {
  await pb.collection('services').authWithPassword(config.email, config.password)
}

async function start() {
  // PocketBase peut démarrer après nous : on réessaie jusqu'à ce qu'il réponde.
  for (let wait = 2000; ; wait = Math.min(wait * 2, 30_000)) {
    try {
      await login()
      break
    } catch (err) {
      log(`PocketBase injoignable ou identifiants refusés (${err.status ?? err.message}), nouvel essai dans ${wait / 1000} s`)
      await sleep(wait)
    }
  }
  await loadPlayers()

  await pb.collection('photos').subscribe('*', safe('photo', onPhoto))
  await pb.collection('reactions').subscribe('*', safe('réaction', onReaction))
  await pb.collection('poses').subscribe('*', safe('pose', onPose))
  let connections = 0
  await pb.realtime.subscribe('PB_CONNECT', () => {
    if (connections++ > 0) log('Temps réel reconnecté')
  })
  log(`Service de notifications prêt${config.dryRun ? ' (mode essai, rien n’est envoyé)' : ''}`)

  // Session renouvelée bien avant son expiration.
  setInterval(() => login().catch((err) => log('Reconnexion impossible :', err.message)), 12 * 3600 * 1000)
}

// Arrêt propre : on envoie les réactions en attente avant de quitter.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, async () => {
    log('Arrêt demandé')
    reactions.flushAll()
    await sleep(1500)
    process.exit(0)
  })
}

// --- Lancement ------------------------------------------------------------------

/** Configuration incomplète ou invalide : on reste en veille plutôt que de redémarrer en boucle. */
function idle(reason) {
  log(`${reason} Corrige .env (scripts/setup-push.sh) puis : docker compose up -d push`)
  setInterval(() => {}, 1 << 30)
}

const missing = ['email', 'password', 'vapidPublic', 'vapidPrivate'].filter((k) => !config[k])
let vapidError = null
if (!missing.length) {
  try {
    webpush.setVapidDetails(config.vapidSubject, config.vapidPublic, config.vapidPrivate)
  } catch (err) {
    vapidError = err.message
  }
}
if (missing.length) idle('Notifications non configurées (variables manquantes dans .env).')
else if (vapidError) idle(`Configuration VAPID invalide : ${vapidError}.`)
else {
  start().catch((err) => {
    log('Erreur fatale :', err)
    process.exit(1)
  })
}
