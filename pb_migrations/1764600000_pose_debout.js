/// <reference path="../pb_data/types.d.ts" />

// Nouvelle pose intégrée : « Debout », ajoutée en fin d'album.
// Rien n'est fait si elle existe déjà (par exemple ajoutée à la main).

migrate((app) => {
  const existing = app.findRecordsByFilter("poses", "sketch_key = 'debout' || name = 'Debout'", "", 1, 0)
  if (existing.length) return

  const last = app.findRecordsByFilter("poses", "", "-order", 1, 0)
  const order = last.length ? last[0].getInt("order") + 1 : 1

  const record = new Record(app.findCollectionByNameOrId("poses"))
  record.set("sketch_key", "debout")
  record.set("name", "Debout")
  record.set("description", "Dressé sur ses pattes arrière, les pattes avant tendues pour attraper quelque chose.")
  record.set("difficulty", "moyen")
  record.set("order", order)
  app.save(record)
}, (app) => {
  for (const r of app.findRecordsByFilter("poses", "sketch_key = 'debout'", "", 0, 0)) app.delete(r)
})
