/// <reference path="../pb_data/types.d.ts" />

// Nouvelle pose intégrée : « Sur une chaise », ajoutée en fin d'album.
// Rien n'est fait si elle existe déjà (par exemple ajoutée à la main).

migrate((app) => {
  const existing = app.findRecordsByFilter("poses", "sketch_key = 'chaise' || name = 'Sur une chaise'", "", 1, 0)
  if (existing.length) return

  const last = app.findRecordsByFilter("poses", "", "-order", 1, 0)
  const order = last.length ? last[0].getInt("order") + 1 : 1

  const record = new Record(app.findCollectionByNameOrId("poses"))
  record.set("sketch_key", "chaise")
  record.set("name", "Sur une chaise")
  record.set("description", "Installé sur l'assise d'une chaise, comme s'il attendait le repas.")
  record.set("difficulty", "facile")
  record.set("order", order)
  app.save(record)
}, (app) => {
  for (const r of app.findRecordsByFilter("poses", "sketch_key = 'chaise'", "", 0, 0)) app.delete(r)
})
