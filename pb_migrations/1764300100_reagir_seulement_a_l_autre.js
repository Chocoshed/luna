/// <reference path="../pb_data/types.d.ts" />

// On ne réagit qu'aux photos de l'autre joueuse.
// Les réactions déjà posées sur ses propres photos sont supprimées.

const BEFORE = '@request.auth.id != "" && @request.body.player = @request.auth.id'
const AFTER = BEFORE + " && @request.body.photo.player != @request.auth.id"

migrate((app) => {
  const collection = app.findCollectionByNameOrId("reactions")
  collection.createRule = AFTER
  app.save(collection)

  const own = app.findRecordsByFilter("reactions", "photo.player = player", "", 0, 0)
  for (const r of own) app.delete(r)
}, (app) => {
  const collection = app.findCollectionByNameOrId("reactions")
  collection.createRule = BEFORE
  app.save(collection)
})
