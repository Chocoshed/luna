#!/bin/sh
# Configure les notifications (V2) : clés VAPID, compte technique du service
# `push`, fichier .env, puis (re)démarre LuNa et le service de notifications.
#
# Usage : ./scripts/setup-push.sh https://luna.votredomaine.fr [--nouvelles-cles]
#
# Relançable sans risque : les clés VAPID existantes sont gardées (en changer
# désabonne tous les téléphones), seul le mot de passe du compte technique est
# renouvelé. --nouvelles-cles force de nouvelles clés VAPID.
set -eu

cd "$(dirname "$0")/.."
URL="${1:-}"
NEW_KEYS=0
[ "${2:-}" = "--nouvelles-cles" ] && NEW_KEYS=1

if [ -z "$URL" ]; then
  echo "Usage : $0 https://luna.votredomaine.fr [--nouvelles-cles]" >&2
  exit 1
fi

ENV_FILE=.env
touch "$ENV_FILE"
chmod 600 "$ENV_FILE"

get_var() {
  grep -E "^$1=" "$ENV_FILE" | tail -n 1 | cut -d= -f2- || true
}

# Remplace (ou ajoute) une variable sans changer les droits du fichier.
set_var() {
  tmp="$(mktemp)"
  grep -vE "^$1=" "$ENV_FILE" > "$tmp" || true
  printf '%s=%s\n' "$1" "$2" >> "$tmp"
  cat "$tmp" > "$ENV_FILE"
  rm -f "$tmp"
}

echo "1/4 Mise à jour de LuNa (migrations des notifications)…"
docker compose up -d --build luna

printf "    Attente de PocketBase"
i=0
until docker exec luna wget -qO- http://127.0.0.1:8090/api/health >/dev/null 2>&1; do
  i=$((i + 1))
  if [ "$i" -gt 60 ]; then
    echo " : PocketBase ne répond pas. Regarde « docker compose logs luna »." >&2
    exit 1
  fi
  printf "."
  sleep 1
done
echo " ok"

echo "2/4 Clés VAPID…"
docker compose build push >/dev/null
if [ -z "$(get_var VAPID_PUBLIC_KEY)" ] || [ "$NEW_KEYS" = 1 ]; then
  keys="$(docker compose run --rm --no-deps -T push node src/vapid.js)"
  set_var VAPID_PUBLIC_KEY "$(printf '%s\n' "$keys" | sed -n 's/^VAPID_PUBLIC_KEY=//p')"
  set_var VAPID_PRIVATE_KEY "$(printf '%s\n' "$keys" | sed -n 's/^VAPID_PRIVATE_KEY=//p')"
  echo "    nouvelles clés générées"
else
  echo "    clés existantes conservées"
fi
# Le « sujet » VAPID doit être une adresse https: (ou mailto:).
case "$URL" in
  https://*) set_var VAPID_SUBJECT "$URL" ;;
  *)
    echo "    Attention : $URL n'est pas en HTTPS ; les notifications ne marchent qu'en HTTPS."
    set_var VAPID_SUBJECT "mailto:luna@example.invalid"
    ;;
esac

echo "3/4 Compte technique du service de notifications…"
creds="$(docker exec luna /pb/pocketbase notifier --dir=/pb/pb_data 2>&1)"
email="$(printf '%s\n' "$creds" | sed -n 's/^NOTIFIER_EMAIL=//p')"
password="$(printf '%s\n' "$creds" | sed -n 's/^NOTIFIER_PASSWORD=//p')"
if [ -z "$email" ] || [ -z "$password" ]; then
  echo "    Échec de la création du compte :" >&2
  printf '%s\n' "$creds" >&2
  exit 1
fi
set_var NOTIFIER_EMAIL "$email"
set_var NOTIFIER_PASSWORD "$password"

echo "4/4 Redémarrage de LuNa et du service de notifications…"
docker compose up -d

echo ""
echo "Notifications configurées. Vérifie le service avec :"
echo "  docker compose logs -f push"
echo "Puis, sur chaque téléphone : LuNa → cloche → « Activer les notifications »."
