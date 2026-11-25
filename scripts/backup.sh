#!/usr/bin/env bash
# ==============================================================================
# InfiKnit Apparel - Automated Linux Backup Script for Hostinger Cron
# Backs up database (MySQL mysqldump or SQLite dev.db) + persistent upload storage
# Usage: ./scripts/backup.sh [optional_target_directory]
# ==============================================================================

set -euo pipefail

TIMESTAMP=$(date +"%Y-%m-%d-%H%M%S")
BACKUP_DIR="${1:-backups}"
STAGE_DIR="${BACKUP_DIR}/stage-${TIMESTAMP}"
ARCHIVE_FILE="${BACKUP_DIR}/infiknit-backup-${TIMESTAMP}.tar.gz"

echo "=================================================="
echo "  InfiKnit Apparel - Disaster Recovery Backup"
echo "  Timestamp: ${TIMESTAMP}"
echo "=================================================="

# Create directories
mkdir -p "${BACKUP_DIR}"
mkdir -p "${STAGE_DIR}/database"
mkdir -p "${STAGE_DIR}/storage"

# 1. Database Backup
echo "[1/3] Backing up database..."
if command -v mysqldump &> /dev/null && [ -n "${MYSQL_DATABASE:-}" ]; then
  MYSQL_HOST="${MYSQL_HOST:-localhost}"
  MYSQL_PORT="${MYSQL_PORT:-3306}"
  MYSQL_USER="${MYSQL_USER:-root}"
  MYSQL_PASSWORD="${MYSQL_PASSWORD:-}"
  echo "  -> Dumping MySQL database: ${MYSQL_DATABASE}..."
  mysqldump -h "${MYSQL_HOST}" -P "${MYSQL_PORT}" -u "${MYSQL_USER}" -p"${MYSQL_PASSWORD}" \
    --single-transaction --quick --routines --triggers "${MYSQL_DATABASE}" > "${STAGE_DIR}/database/dump.sql"
  echo "  -> MySQL dump created successfully."
elif [ -f "packages/database/prisma/dev.db" ]; then
  echo "  -> Copying SQLite dev.db..."
  cp "packages/database/prisma/dev.db" "${STAGE_DIR}/database/dev.db"
  echo "  -> SQLite database snapshot archived."
else
  echo "  -> WARNING: No active database file or MySQL credentials detected."
fi

# 2. Upload Storage Backup
echo "[2/3] Backing up persistent private upload storage..."
if [ -d "storage/infiknit_uploads" ]; then
  cp -r storage/infiknit_uploads/* "${STAGE_DIR}/storage/" 2>/dev/null || true
  FILE_COUNT=$(find "${STAGE_DIR}/storage" -type f | wc -l || echo "0")
  echo "  -> Archived ${FILE_COUNT} storage files (QR versions, tech packs, receipts)."
else
  echo "  -> WARNING: storage/infiknit_uploads not found."
fi

# 3. Create Compressed Tarball
echo "[3/3] Creating compressed archive..."
tar -czf "${ARCHIVE_FILE}" -C "${STAGE_DIR}" database storage
rm -rf "${STAGE_DIR}"

echo "=================================================="
echo "Backup completed successfully!"
echo "Archive: ${ARCHIVE_FILE}"
ls -lh "${ARCHIVE_FILE}"
echo "=================================================="
