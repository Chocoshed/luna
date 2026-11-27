/// <reference path="../pb_data/types.d.ts" />

// Les 24 poses de départ, dans l'ordre de l'album.

const POSES = [
  ["pain", "Le pain", "Pattes repliées sous le corps, comme une miche.", "facile"],
  ["boule", "La boule", "Enroulé sur lui-même, la queue sur le nez.", "facile"],
  ["baillement", "Le bâillement", "Gueule grande ouverte, yeux plissés.", "moyen"],
  ["toilette", "La toilette", "En train de se lécher.", "facile"],
  ["regard", "Le regard fixe", "Les yeux droit dans l'objectif.", "facile"],
  ["dos", "Sur le dos", "Ventre à l'air, pattes en l'air.", "moyen"],
  ["superman", "Superman", "Allongé à plat, pattes avant tendues devant lui.", "moyen"],
  ["carton", "Dans un carton", "Assis ou couché dans une boîte.", "facile"],
  ["liquide", "Le chat liquide", "Tassé dans un bol ou un pot, comme s'il coulait.", "difficile"],
  ["langue", "La langue sortie", "Le petit bout de langue visible.", "difficile"],
  ["clavier", "Sur le clavier", "Installé sur un ordinateur ou un livre ouvert.", "moyen"],
  ["fenetre", "À la fenêtre", "En train de regarder dehors.", "facile"],
  ["etirement", "Le grand étirement", "Dos creusé, pattes avant tendues.", "moyen"],
  ["saut", "Le saut", "Les quatre pattes en l'air.", "difficile"],
  ["patte", "La patte levée", "Une patte en l'air, comme un coucou.", "moyen"],
  ["sentinelle", "La sentinelle", "Assis bien droit, queue autour des pattes.", "facile"],
  ["cache", "Caché", "Seuls les yeux ou la queue dépassent.", "moyen"],
  ["linge", "Dans le linge", "Sur ou dans du linge propre.", "facile"],
  ["chasseur", "Le chasseur", "Tapi, fesses en l'air, prêt à bondir.", "difficile"],
  ["mi-clos", "Les yeux mi-clos", "Air endormi ou un peu méprisant.", "facile"],
  ["soleil", "Au soleil", "Dans une tache de lumière.", "facile"],
  ["sac", "Dans un sac", "Dans un sac en papier ou en tissu.", "moyen"],
  ["bizarre", "La position bizarre", "Coincé dans un endroit improbable.", "moyen"],
  ["flehmen", "Le flehmen", "Bouche entrouverte après avoir senti une odeur.", "difficile"],
]

migrate((app) => {
  const collection = app.findCollectionByNameOrId("poses")
  POSES.forEach(([key, name, description, difficulty], i) => {
    const record = new Record(collection)
    record.set("sketch_key", key)
    record.set("name", name)
    record.set("description", description)
    record.set("difficulty", difficulty)
    record.set("order", i + 1)
    app.save(record)
  })
}, (app) => {
  const keys = POSES.map((p) => p[0])
  const records = app.findAllRecords("poses")
  for (const r of records) {
    if (keys.includes(r.getString("sketch_key"))) app.delete(r)
  }
})
