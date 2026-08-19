#!/usr/bin/env bash
# ==============================================================================
# Automated PostgreSQL Production Backup Script
# Schedule to run every Sunday via crontab:
# 0 3 * * 0 /bin/bash /path/to/ocs-helpdesk/scripts/backup-db.sh >> /var/log/ocs-db-backup.log 2>&1
# ==============================================================================

set -euo pipefail

# Directory where script resides & project root
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "${SCRIPT_DIR}")"

# Load environment variables if .env.production exists
if [ -f "${PROJECT_ROOT}/.env.production" ]; then
  export $(grep -v '^#' "${PROJECT_ROOT}/.env.production" | xargs)
fi

# Configuration
BACKUP_DIR="${HOME}/backups/ocs-helpdesk"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
CONTAINER_NAME="ocs-postgres"
DB_USER="${POSTGRES_USER:-postgres}"
DB_NAME="${POSTGRES_DB:-ocs_helpdesk}"
# Retain backups for 90 days (~12 weekly Sunday backups)
RETENTION_DAYS=90

mkdir -p "${BACKUP_DIR}"

BACKUP_FILE="${BACKUP_DIR}/ocs_db_sunday_${TIMESTAMP}.sql.gz"

echo "======================================================================"
echo "📦 Starting Sunday PostgreSQL Backup: ${TIMESTAMP}"
echo "======================================================================"

# Check if PostgreSQL container is running
if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
  echo "❌ Error: Docker container '${CONTAINER_NAME}' is not running!"
  exit 1
fi

# Execute pg_dump inside postgres container and compress
docker exec -t "${CONTAINER_NAME}" pg_dump -U "${DB_USER}" "${DB_NAME}" | gzip > "${BACKUP_FILE}"

echo "✅ Backup successfully saved to: ${BACKUP_FILE}"
echo "📊 Compressed Backup Size: $(du -h "${BACKUP_FILE}" | cut -f1)"

# Clean up backups older than RETENTION_DAYS
echo "🧹 Cleaning up backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -type f -name "ocs_db_*.sql.gz" -mtime +${RETENTION_DAYS} -delete

echo "✨ Sunday backup procedure finished at $(date)!"
