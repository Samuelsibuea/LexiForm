#!/usr/bin/env bash
# NFR-06 — Daily automated backup for SQLite persistence.
# Run via cron: 0 2 * * * /path/to/lexiform/backend/scripts/backup.sh
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
DB_PATH="${DB_PATH:-./data/lexiform.sqlite}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

mkdir -p "$BACKUP_DIR"

if [ ! -f "$DB_PATH" ]; then
  echo "WARN: DB not found at $DB_PATH — nothing to back up."
  exit 0
fi

# Use sqlite3 backup API (safe hot backup, doesn't block writes)
BACKUP_FILE="$BACKUP_DIR/lexiform_${TIMESTAMP}.sqlite"
sqlite3 "$DB_PATH" ".backup '$BACKUP_FILE'"

# Compress
gzip -f "$BACKUP_FILE"
echo "Backup created: ${BACKUP_FILE}.gz"

# Prune old backups
find "$BACKUP_DIR" -name "lexiform_*.sqlite.gz" -mtime +${RETENTION_DAYS} -delete
echo "Old backups pruned (>${RETENTION_DAYS} days)"
