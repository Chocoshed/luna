#!/bin/sh
# Crée (ou réinitialise) les joueuses Lumi et Navet avec des mots de passe
# aléatoires, puis affiche leurs deux liens privés.
#
# Usage : ./scripts/create-players.sh https://luna.votredomaine.fr
#
# Réinitialiser change les mots de passe : les anciens liens et les sessions
# ouvertes ne fonctionnent plus (il faut renvoyer les nouveaux liens).
set -eu

URL="${1:-}"
CONTAINER="${LUNA_CONTAINER:-luna}"

if [ -z "$URL" ]; then
  echo "Usage : $0 https://luna.votredomaine.fr" >&2
  exit 1
fi

if ! docker ps --format '{{.Names}}' | grep -qx "$CONTAINER"; then
  echo "Le conteneur « $CONTAINER » ne tourne pas. Lance d'abord : docker compose up -d --build" >&2
  exit 1
fi

# La commande `players` est définie dans pb_hooks/players.pb.js.
# Les liens sont affichés ici et ne sont enregistrés nulle part.
docker exec "$CONTAINER" /pb/pocketbase players "$URL" --dir=/pb/pb_data 2>&1
