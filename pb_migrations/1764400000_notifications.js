/// <reference path="../pb_data/types.d.ts" />

// V2 — notifications :
// - `services` : comptes techniques (le service d'envoi `push`), en lecture seule ;
// - `push_subscriptions` : un abonnement Web Push par appareil, avec ses préférences ;
// - les règles d'écriture des poses sont réservées aux joueuses.

const PLAYER = '@request.auth.collectionName = "players"'
const SERVICE = '@request.auth.collectionName = "services"'
const OWNER = "player = @request.auth.id"

migrate((app) => {
  const services = new Collection({
    type: "auth",
    name: "services",
    listRule: null,
    viewRule: null,
    createRule: null,
    updateRule: null,
    deleteRule: null,
    authRule: "",
    manageRule: null,
    passwordAuth: { enabled: true, identityFields: ["email"] },
    oauth2: { enabled: false },
    otp: { enabled: false },
    mfa: { enabled: false },
    authAlert: { enabled: false },
    authToken: { duration: 2592000 }, // 30 jours (le service se reconnecte bien avant)
    fields: [],
  })
  app.save(services)

  const players = app.findCollectionByNameOrId("players")
  const subs = new Collection({
    type: "base",
    name: "push_subscriptions",
    listRule: `${OWNER} || ${SERVICE}`,
    viewRule: `${OWNER} || ${SERVICE}`,
    createRule: `${PLAYER} && @request.body.player = @request.auth.id`,
    updateRule: `${OWNER} && (@request.body.player:isset = false || @request.body.player = @request.auth.id)`,
    deleteRule: `${OWNER} || ${SERVICE}`,
    fields: [
      { name: "player", type: "relation", required: true, collectionId: players.id, maxSelect: 1, cascadeDelete: true },
      { name: "endpoint", type: "text", required: true, max: 2048 },
      { name: "keys", type: "json", required: true, maxSize: 2000 },
      { name: "notify_photos", type: "bool" },
      { name: "notify_reactions", type: "bool" },
      { name: "notify_poses", type: "bool" },
      { name: "created", type: "autodate", onCreate: true },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_push_endpoint ON push_subscriptions (endpoint)"],
  })
  app.save(subs)

  // Le compte de service peut lire l'album mais jamais le modifier.
  const poses = app.findCollectionByNameOrId("poses")
  poses.updateRule = PLAYER
  poses.deleteRule = PLAYER
  app.save(poses)
}, (app) => {
  const poses = app.findCollectionByNameOrId("poses")
  poses.updateRule = '@request.auth.id != ""'
  poses.deleteRule = '@request.auth.id != ""'
  app.save(poses)
  for (const name of ["push_subscriptions", "services"]) {
    try {
      app.delete(app.findCollectionByNameOrId(name))
    } catch (_) {}
  }
})
