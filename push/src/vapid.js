// Génère une paire de clés VAPID, au format attendu dans .env.
// À ne faire qu'une fois : changer de clés invalide tous les abonnements.
import * as webpush from 'web-push'

const { publicKey, privateKey } = webpush.generateVAPIDKeys()
console.log(`VAPID_PUBLIC_KEY=${publicKey}`)
console.log(`VAPID_PRIVATE_KEY=${privateKey}`)
