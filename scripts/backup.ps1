# Database and Upload Storage Backup Utility for InfiKnit Apparel
$timestamp = Get-Date -Format "yyyy-MM-dd-HHmmss"
$backupDir = "backups"
$targetZip = "$backupDir/infiknit-backup-$timestamp.zip"
$stageDir = "backups/stage-$timestamp"

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  InfiKnit Apparel - Disaster Recovery Backup     " -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

if (-not (Test-Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
}

New-Item -ItemType Directory -Path "$stageDir" -Force | Out-Null
New-Item -ItemType Directory -Path "$stageDir/database" -Force | Out-Null
New-Item -ItemType Directory -Path "$stageDir/storage" -Force | Out-Null

# 1. Backup SQLite or MySQL dump
Write-Host "`n[1/3] Backing up database snapshot..." -ForegroundColor Yellow
if (Test-Path "packages/database/prisma/dev.db") {
    Copy-Item -Path "packages/database/prisma/dev.db" -Destination "$stageDir/database/dev.db" -Force
    Write-Host "  -> SQLite database snapshot archived." -ForegroundColor Green
} else {
    Write-Host "  -> Note: In production MySQL, invoke mysqldump via cron or SSH." -ForegroundColor Yellow
}

# 2. Backup Persistent Upload Storage (QR codes, artwork, payment receipts)
Write-Host "`n[2/3] Backing up private storage assets..." -ForegroundColor Yellow
if (Test-Path "storage/infiknit_uploads") {
    Copy-Item -Path "storage/infiknit_uploads/*" -Destination "$stageDir/storage/" -Recurse -Force
    Write-Host "  -> Storage directory (QR versions, proofs, receipts) archived." -ForegroundColor Green
} else {
    Write-Host "  -> Storage directory empty or missing." -ForegroundColor Yellow
}

# 3. Create Compressed Archive
Write-Host "`n[3/3] Compressing backup bundle..." -ForegroundColor Yellow
Compress-Archive -Path "$stageDir/*" -DestinationPath $targetZip -Force
Remove-Item -Path $stageDir -Recurse -Force

Write-Host "`nBackup created successfully at: $targetZip" -ForegroundColor Green
Get-Item $targetZip | Select-Object Name, Length, LastWriteTime
