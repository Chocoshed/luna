/// <reference path="../pb_data/types.d.ts" />

// Nouvelle réaction : pouce vers le bas.

migrate((app) => {
  const collection = app.findCollectionByNameOrId("reactions")
  const field = collection.fields.getByName("type")
  field.values = ["coeur", "etoile", "rire", "waouh", "pouce_bas"]
  app.save(collection)
}, (app) => {
  const old = app.findRecordsByFilter("reactions", "type = 'pouce_bas'", "", 0, 0)
  for (const r of old) app.delete(r)
  const collection = app.findCollectionByNameOrId("reactions")
  const field = collection.fields.getByName("type")
  field.values = ["coeur", "etoile", "rire", "waouh"]
  app.save(collection)
})
