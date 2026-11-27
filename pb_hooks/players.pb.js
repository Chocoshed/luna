/// <reference path="../pb_data/types.d.ts" />

// Commande console : ./pocketbase players https://luna.votredomaine.fr
// Crée (ou réinitialise) les joueuses Lumi et Navet avec un mot de passe
// long et aléatoire, puis affiche les deux liens privés.
// Réinitialiser change le mot de passe : les anciens liens et sessions ne marchent plus.
$app.rootCmd.addCommand(
  new Command({
    use: "players [url-publique]",
    short: "Crée ou réinitialise Lumi et Navet et affiche leurs liens privés",
    run: (cmd, args) => {
      const base64url = (str) => {
        const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
        const bytes = []
        for (const ch of unescape(encodeURIComponent(str))) bytes.push(ch.charCodeAt(0))
        let out = ""
        for (let i = 0; i < bytes.length; i += 3) {
          const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0)
          out += chars[(n >> 18) & 63] + chars[(n >> 12) & 63]
          if (i + 1 < bytes.length) out += chars[(n >> 6) & 63]
          if (i + 2 < bytes.length) out += chars[n & 63]
        }
        return out
      }

      const base = String(args[0] || "http://localhost:5173").replace(/\/+$/, "")
      const collection = $app.findCollectionByNameOrId("players")
      const players = [
        { key: "lumi", cat: "Lumi" },
        { key: "navet", cat: "Navet" },
      ]

      cmd.println("")
      for (const p of players) {
        const email = p.key + "@luna.local"
        let record
        try {
          record = $app.findAuthRecordByEmail("players", email)
        } catch (_) {
          record = new Record(collection)
        }
        const password = $security.randomString(48)
        record.set("email", email)
        record.set("emailVisibility", false)
        record.set("verified", true)
        record.set("cat_name", p.cat)
        record.set("color", p.key)
        record.setPassword(password)
        $app.save(record)

        const token = base64url(email + ":" + password)
        cmd.println("Lien privé de la propriétaire de " + p.cat + " :")
        cmd.println("  " + base + "/#/join/" + token)
        cmd.println("")
      }
      cmd.println("Envoie chaque lien à sa propriétaire, et à elle seule.")
    },
  }),
)
