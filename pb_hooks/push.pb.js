/// <reference path="../pb_data/types.d.ts" />

// Clé publique VAPID, nécessaire au téléphone pour s'abonner aux notifications.
// Elle vient de la variable d'environnement VAPID_PUBLIC_KEY (fichier .env sur le Pi).
routerAdd(
  "GET",
  "/api/luna/vapid",
  (e) => {
    const publicKey = $os.getenv("VAPID_PUBLIC_KEY")
    if (!publicKey) {
      return e.json(503, { message: "Les notifications ne sont pas configurées sur le serveur." })
    }
    return e.json(200, { publicKey })
  },
  $apis.requireAuth("players"),
)

// Commande console : ./pocketbase notifier
// Crée (ou réinitialise) le compte technique du service `push` et affiche
// les deux lignes à mettre dans .env (scripts/setup-push.sh s'en charge).
$app.rootCmd.addCommand(
  new Command({
    use: "notifier",
    short: "Crée ou réinitialise le compte du service de notifications",
    run: (cmd) => {
      const email = "notifier@luna.local"
      const collection = $app.findCollectionByNameOrId("services")
      let record
      try {
        record = $app.findAuthRecordByEmail("services", email)
      } catch (_) {
        record = new Record(collection)
      }
      const password = $security.randomString(48)
      record.set("email", email)
      record.set("emailVisibility", false)
      record.set("verified", true)
      record.setPassword(password)
      $app.save(record)
      cmd.println("NOTIFIER_EMAIL=" + email)
      cmd.println("NOTIFIER_PASSWORD=" + password)
    },
  }),
)
