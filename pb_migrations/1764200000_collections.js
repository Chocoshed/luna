/// <reference path="../pb_data/types.d.ts" />

// Collections de LuNa : players (auth), poses, photos, reactions.
// Aucune lecture anonyme : toutes les règles exigent une session.

const AUTH = '@request.auth.id != ""'

migrate((app) => {
  // --- players : les deux joueuses (Lumi et Navet) ---------------------------
  const players = new Collection({
    type: "auth",
    name: "players",
    listRule: AUTH,
    viewRule: AUTH,
    createRule: null, // création réservée au superuser (commande `players`)
    updateRule: null,
    deleteRule: null,
    authRule: "",
    manageRule: null,
    passwordAuth: { enabled: true, identityFields: ["email"] },
    oauth2: { enabled: false },
    otp: { enabled: false },
    mfa: { enabled: false },
    authAlert: { enabled: false },
    // Session longue : le lien privé ne sert qu'à la première connexion.
    authToken: { duration: 31536000 }, // 1 an
    // Jeton d'accès aux fichiers protégés (photos) : 7 jours.
    fileToken: { duration: 604800 },
    fields: [
      { name: "cat_name", type: "text", required: true, max: 40 },
      { name: "color", type: "select", required: true, maxSelect: 1, values: ["lumi", "navet"] },
    ],
  })
  app.save(players)

  // --- poses -----------------------------------------------------------------
  const poses = new Collection({
    type: "base",
    name: "poses",
    listRule: AUTH,
    viewRule: AUTH,
    createRule: AUTH + " && @request.body.created_by = @request.auth.id",
    updateRule: AUTH,
    deleteRule: AUTH,
    fields: [
      { name: "name", type: "text", required: true, max: 80 },
      { name: "description", type: "text", required: true, max: 300 },
      { name: "difficulty", type: "select", required: true, maxSelect: 1, values: ["facile", "moyen", "difficile"] },
      { name: "order", type: "number", onlyInt: true },
      { name: "sketch_key", type: "text", max: 40 },
      {
        name: "image",
        type: "file",
        maxSelect: 1,
        maxSize: 2 * 1024 * 1024,
        mimeTypes: ["image/svg+xml", "image/png", "image/jpeg", "image/webp"],
        protected: true,
      },
      { name: "created_by", type: "relation", collectionId: players.id, maxSelect: 1, cascadeDelete: false },
      { name: "created", type: "autodate", onCreate: true },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
  })
  app.save(poses)

  // --- photos : une par pose et par joueuse ------------------------------------
  const photos = new Collection({
    type: "base",
    name: "photos",
    listRule: AUTH,
    viewRule: AUTH,
    createRule: AUTH + " && @request.body.player = @request.auth.id",
    // Seule la propriétaire peut remplacer sa photo, sans changer de pose ni de joueuse.
    updateRule:
      AUTH +
      " && player = @request.auth.id" +
      " && (@request.body.player:isset = false || @request.body.player = @request.auth.id)" +
      " && (@request.body.pose:isset = false || @request.body.pose = pose)",
    deleteRule: AUTH + " && player = @request.auth.id",
    fields: [
      { name: "pose", type: "relation", required: true, collectionId: poses.id, maxSelect: 1, cascadeDelete: true },
      { name: "player", type: "relation", required: true, collectionId: players.id, maxSelect: 1, cascadeDelete: false },
      {
        name: "image",
        type: "file",
        required: true,
        maxSelect: 1,
        maxSize: 5 * 1024 * 1024,
        mimeTypes: ["image/jpeg", "image/webp"],
        thumbs: ["400x400", "0x1200"],
        protected: true,
      },
      { name: "created", type: "autodate", onCreate: true },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_photos_pose_player ON photos (pose, player)"],
  })
  app.save(photos)

  // --- reactions ---------------------------------------------------------------
  const reactions = new Collection({
    type: "base",
    name: "reactions",
    listRule: AUTH,
    viewRule: AUTH,
    createRule: AUTH + " && @request.body.player = @request.auth.id",
    updateRule: null,
    deleteRule: AUTH + " && player = @request.auth.id",
    fields: [
      { name: "photo", type: "relation", required: true, collectionId: photos.id, maxSelect: 1, cascadeDelete: true },
      { name: "player", type: "relation", required: true, collectionId: players.id, maxSelect: 1, cascadeDelete: false },
      { name: "type", type: "select", required: true, maxSelect: 1, values: ["coeur", "etoile", "rire", "waouh"] },
      { name: "created", type: "autodate", onCreate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_reactions_photo_player_type ON reactions (photo, player, type)"],
  })
  app.save(reactions)
}, (app) => {
  for (const name of ["reactions", "photos", "poses", "players"]) {
    try {
      app.delete(app.findCollectionByNameOrId(name))
    } catch (_) {}
  }
})
