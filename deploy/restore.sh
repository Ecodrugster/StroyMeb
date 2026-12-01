#!/usr/bin/env bash
set -euo pipefail

# Restore PostgreSQL database from a .sql.gz backup file.
# Usage: ./deploy/restore.sh /var/backups/stroymeb/stroymeb_2026-12-01_03-00-00.sql.gz

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <path-to-backup.sql.gz>"
  exit 1
fi

BACKUP_FILE="$1"
if [[ ! -f "${BACKUP_FILE}" ]]; then
  echo "ERROR: Backup file not found: ${BACKUP_FILE}"
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

# shellcheck disable=SC1091
source .env

read -r -p "ВНИМАНИЕ: Это перезапишет текущую БД '${POSTGRES_DB:-stroymeb}'. Продолжить? (yes/no): " CONFIRM
if [[ "${CONFIRM}" != "yes" ]]; then
  echo "Отменено."
  exit 0
fi

echo "==> Restoring from ${BACKUP_FILE}..."
gunzip -c "${BACKUP_FILE}" | docker compose -f docker-compose.prod.yml exec -T postgres \
  psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB:-stroymeb}"

echo "==> Restore completed successfully."
