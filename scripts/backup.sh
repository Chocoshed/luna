#!/bin/sh
# Sauvegarde de pb_data (bases SQLite + fichiers envoyés), avec rotation.
#
# Usage : sudo ./scripts/backup.sh [dossier_de_destination]
#   LUNA_BACKUP_KEEP : nombre d'archives à garder (14 par défaut)
#   LUNA_CONTAINER   : nom du conteneur (luna par défaut)
#
# Exemple de cron (root), tous les jours à 3 h :
#   0 3 * * * /home/pi/luna/scripts/backup.sh /home/pi/sauvegardes-luna >> /var/log/luna-backup.log 2>&1
set -eu

cd "$(dirname "$0")/.."
DATA="./pb_data"
DEST="${1:-${LUNA_BACKUP_DIR:-./backups}}"
KEEP="${LUNA_BACKUP_KEEP:-14}"
CONTAINER="${LUNA_CONTAINER:-luna}"
STAMP="$(date +%Y-%m-%d_%H%M%S)"

[ -d "$DATA" ] || { echo "Dossier $DATA introuvable" >&2; exit 1; }
mkdir -p "$DEST"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/pb_data"

if command -v sqlite3 >/dev/null 2>&1; then
  # Copie cohérente « à chaud » des bases, sans arrêter l'appli.
  for db in data.db auxiliary.db; do
    if [ -f "$DATA/$db" ]; then
      sqlite3 "$DATA/$db" ".backup '$TMP/pb_data/$db'"
    fi
  done
  if [ -d "$DATA/storage" ]; then
    cp -a "$DATA/storage" "$TMP/pb_data/"
  fi
else
  # Sans sqlite3 : on arrête le conteneur quelques secondes pour copier
  # un état cohérent, et on le redémarre quoi qu'il arrive.
  echo "sqlite3 absent : arrêt bref du conteneur $CONTAINER pendant la copie"
  docker stop "$CONTAINER" >/dev/null
  status=0
  cp -a "$DATA/." "$TMP/pb_data/" || status=$?
  docker start "$CONTAINER" >/dev/null
  [ "$status" -eq 0 ] || { echo "La copie a échoué" >&2; exit "$status"; }
fi

ARCHIVE="$DEST/luna-$STAMP.tar.gz"
tar -czf "$ARCHIVE" -C "$TMP" pb_data
echo "Sauvegarde créée : $ARCHIVE ($(du -h "$ARCHIVE" | cut -f1))"

# Rotation : on garde les $KEEP plus récentes.
ls -1t "$DEST"/luna-*.tar.gz 2>/dev/null | tail -n +"$((KEEP + 1))" | while read -r old; do
  rm -f "$old"
  echo "Ancienne sauvegarde supprimée : $old"
done
