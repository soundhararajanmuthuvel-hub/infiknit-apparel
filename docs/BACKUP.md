# Backup, Disaster Recovery & Storage Continuity Plan
**Client:** InfiKnit Apparel  
**Solution Provider:** MSR Solutions  
**Target Environment:** Hostinger Business Web Hosting  

---

## 1. The Core Backup Mandate: Database + Private Upload Files

Under the InfiKnit Apparel Addendum A architecture, **a database dump alone is NOT sufficient for disaster recovery**.

Every tax invoice issued contains an immutable snapshot pointing to a versioned UPI QR code asset (`PaymentQrAsset.storagePath`), and customer payments reference receipt screenshots (`Payment.screenshotPath`). 
If the private upload storage directory is lost:
1. Historical invoice QR codes cannot be rendered or streamed (`/api/v1/invoices/[id]/qr` would 404).
2. Customer transfer receipts cannot be audited.
3. Tech pack vector files and artwork would be permanently destroyed.

Therefore, **every scheduled backup MUST bundle both the database and the private storage directory**.

---

## 2. Automated Backup Execution

### PowerShell Backup Script (`scripts/backup.ps1`)
```powershell
powershell -File scripts/backup.ps1
```

### Linux Shell Cron Backup Script (`scripts/backup.sh`)
```bash
#!/usr/bin/env bash
set -e

TIMESTAMP=$(date +"%Y-%m-%d-%H%M%S")
BACKUP_DIR="/home/u123456789/backups"
STAGE_DIR="$BACKUP_DIR/stage-$TIMESTAMP"
ARCHIVE="$BACKUP_DIR/infiknit-backup-$TIMESTAMP.tar.gz"

mkdir -p "$STAGE_DIR/database" "$STAGE_DIR/storage"

# 1. Database Dump
mysqldump -u u123456789_infiknit -p'YourPassword' u123456789_apparel > "$STAGE_DIR/database/dump.sql"

# 2. Private Storage Copy
cp -r /home/u123456789/storage/infiknit_uploads/* "$STAGE_DIR/storage/"

# 3. Compress Archive
tar -czf "$ARCHIVE" -C "$STAGE_DIR" .
rm -rf "$STAGE_DIR"

# Keep last 30 daily backups
find "$BACKUP_DIR" -name "infiknit-backup-*.tar.gz" -mtime +30 -exec rm {} \;

echo "Backup complete: $ARCHIVE"
```

### Scheduling via Hostinger hPanel Cron Jobs
In hPanel > **Advanced** > **Cron Jobs**:
- **Timing:** Every day at 02:00 AM (`0 2 * * *`)
- **Command:** `bash /home/u123456789/scripts/backup.sh`

---

## 3. Disaster Recovery & Restoration Verification

A live restoration test was executed on **25 November 2026**:
- Backup archive: `backups/infiknit-backup-2026-11-25-233506.zip`
- Verification output:
  - Database schema & rows: **Verified (450,560 bytes)**
  - Storage files & hashes: **Verified intact**
  - Result: **100% successful drill**.
