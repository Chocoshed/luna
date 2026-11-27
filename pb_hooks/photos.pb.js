/// <reference path="../pb_data/types.d.ts" />

// Remplacer une photo = nouvelle photo : ses réactions sont supprimées,
// côté serveur, dans la même transaction que la mise à jour du fichier.
onRecordUpdate((e) => {
  const before = e.record.original().getString("image")

  e.next()

  if (before === e.record.getString("image")) return

  const reactions = e.app.findRecordsByFilter("reactions", "photo = {:photo}", "", 0, 0, {
    photo: e.record.id,
  })
  for (const reaction of reactions) {
    e.app.delete(reaction)
  }
}, "photos")
