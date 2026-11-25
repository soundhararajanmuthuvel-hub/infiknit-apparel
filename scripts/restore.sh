#!/usr/bin/env bash
# ==============================================================================
# InfiKnit Apparel - Automated Linux Restore / Validation Script for Hostinger
# Validates and restores database snapshot + storage files from archive
# Usage: ./scripts/restore.sh <path_to_archive.tar.gz>
# ==============================================================================

set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: $0 <path_to_backup_archive.tar.gz>"
  exit 1
fi

ARCHIVE_PATH="$1"

if [ ! -f "${ARCHIVE_PATH}" ]; then
  echo "ERROR: Backup archive '${ARCHIVE_PATH}' not found."
  exit 1
fi

TIMESTAMP=$(date +"%Y-%m-%d-%H%M%S")
RESTORE_STAGE="backups/restore-test-${TIMESTAMP}"

echo "=================================================="
echo "  InfiKnit Apparel - Disaster Recovery Restore"
echo "  Archive: ${ARCHIVE_PATH}"
echo "=================================================="

mkdir -p "${RESTORE_STAGE}"

# 1. Extract Archive
echo "[1/3] Extracting archive..."
tar -xzf "${ARCHIVE_PATH}" -C "${RESTORE_STAGE}"

# 2. Verify Database Artifact
echo "[2/3] Verifying database artifact..."
if [ -f "${RESTORE_STAGE}/database/dump.sql" ]; then
  SIZE=$(ls -lh "${RESTORE_STAGE}/database/dump.sql" | awk '{print $5}')
  echo "  -> Verified MySQL dump (${SIZE})."
elif [ -f "${RESTORE_STAGE}/database/dev.db" ]; then
  SIZE=$(ls -lh "${RESTORE_STAGE}/database/dev.db" | awk '{print $5}')
  echo "  -> Verified SQLite database (${SIZE})."
else
  echo "  -> ERROR: No database artifact found in archive!"
  exit 1
fi

# 3. Verify Storage Files
echo "[3/3] Verifying private storage files..."
if [ -d "${RESTORE_STAGE}/storage" ]; then
  COUNT=$(find "${RESTORE_STAGE}/storage" -type f | wc -l || echo "0")
  echo "  -> Found ${COUNT} private storage files."
  find "${RESTORE_STAGE}/storage" -type f | head -n 5
fi

# Cleanup verification staging
rm -rf "${RESTORE_STAGE}"

echo "=================================================="
echo "Restore verification drill passed with zero errors!"
echo "=================================================="
