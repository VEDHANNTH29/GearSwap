#!/usr/bin/env bash
set -euo pipefail

# GearSwap MySQL backup and restore helper script.
# Usage:
#   DB_HOST=... DB_PORT=3306 DB_NAME=... DB_USER=... DB_PASSWORD=... ./backup-db.sh backup [output_dir]
#   DB_HOST=... DB_PORT=3306 DB_NAME=... DB_USER=... DB_PASSWORD=... ./backup-db.sh restore <backup.sql.gz>

ACTION="${1:-backup}"
DB_HOST="${DB_HOST:?DB_HOST is required}"
DB_PORT="${DB_PORT:-3306}"
DB_NAME="${DB_NAME:?DB_NAME is required}"
DB_USER="${DB_USER:?DB_USER is required}"
DB_PASSWORD="${DB_PASSWORD:?DB_PASSWORD is required}"

export MYSQL_PWD="$DB_PASSWORD"

if [ "$ACTION" = "backup" ]; then
  OUT_DIR="${2:-./backups}"
  mkdir -p "$OUT_DIR"
  TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
  OUT_FILE="$OUT_DIR/gearswap_${DB_NAME}_${TIMESTAMP}.sql.gz"
  mysqldump \
    --host="$DB_HOST" \
    --port="$DB_PORT" \
    --user="$DB_USER" \
    --single-transaction \
    --routines \
    --triggers \
    --set-gtid-purged=OFF \
    "$DB_NAME" | gzip > "$OUT_FILE"
  echo "Backup created: $OUT_FILE"
elif [ "$ACTION" = "restore" ]; then
  BACKUP_FILE="${2:?Path to .sql.gz backup file is required}"
  gzip -dc "$BACKUP_FILE" | mysql \
    --host="$DB_HOST" \
    --port="$DB_PORT" \
    --user="$DB_USER" \
    "$DB_NAME"
  echo "Database restored from: $BACKUP_FILE"
else
  echo "Unknown action: $ACTION (expected backup or restore)" >&2
  exit 1
fi
