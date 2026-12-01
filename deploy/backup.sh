#!/usr/bin/env bash
set -euo pipefail

# Daily compressed PostgreSQL backup with 14-day retention.
# Usage: ./deploy/backup.sh

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

if [[ ! -f .env ]]; then
  echo "ERROR: .env file not found in ${ROOT_DIR}"
  exit 1
fi

# shellcheck disable=SC1091
source .env

BACKUP_DIR="${BACKUP_DIR:-/var/backups/stroymeb}"
if [[ ! -w "$(dirname "${BACKUP_DIR}")" && ! -d "${BACKUP_DIR}" ]]; then
  BACKUP_DIR="${ROOT_DIR}/backups"
fi
mkdir -p "${BACKUP_DIR}"

TIMESTAMP="$(date +%Y-%m-%d_%H-%M-%S)"
OUT_FILE="${BACKUP_DIR}/stroymeb_${TIMESTAMP}.sql.gz"

echo "[$(date -Iseconds)] Starting PostgreSQL backup to ${OUT_FILE}..."
docker compose -f docker-compose.prod.yml exec -T postgres \
  pg_dump -U "${POSTGRES_USER}" "${POSTGRES_DB:-stroymeb}" | gzip > "${OUT_FILE}"

# Keep last 14 days
find "${BACKUP_DIR}" -type f -name 'stroymeb_*.sql.gz' -mtime +14 -delete
echo "[$(date -Iseconds)] Backup completed successfully ($(du -h "${OUT_FILE}" | cut -f1))."
