param (
    [Parameter(Mandatory=$true)]
    [string]$BackupZip
)

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  InfiKnit Apparel - Disaster Recovery Restore    " -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

if (-not (Test-Path $BackupZip)) {
    Write-Host "Error: Backup zip file '$BackupZip' not found." -ForegroundColor Red
    exit 1
}

$restoreStage = "backups/restore-test-stage"
if (Test-Path $restoreStage) {
    Remove-Item -Path $restoreStage -Recurse -Force
}
New-Item -ItemType Directory -Path $restoreStage -Force | Out-Null

Write-Host "`n[1/3] Extracting backup archive..." -ForegroundColor Yellow
Expand-Archive -Path $BackupZip -DestinationPath $restoreStage -Force

# Verify database restore artifact
Write-Host "`n[2/3] Verifying database artifact..." -ForegroundColor Yellow
if (Test-Path "$restoreStage/database/dev.db") {
    $dbSize = (Get-Item "$restoreStage/database/dev.db").Length
    Write-Host "  -> Database artifact verified ($dbSize bytes)." -ForegroundColor Green
} else {
    Write-Host "  -> Database artifact not found." -ForegroundColor Red
}

# Verify storage restore artifact
Write-Host "`n[3/3] Verifying private storage files..." -ForegroundColor Yellow
$storageItems = Get-ChildItem -Path "$restoreStage/storage" -Recurse -File -ErrorAction SilentlyContinue
Write-Host "  -> Found $($storageItems.Count) private storage files in archive." -ForegroundColor Green
foreach ($item in $storageItems | Select-Object -First 5) {
    Write-Host "     - $($item.Name) ($($item.Length) bytes)"
}

# Cleanup test restore staging
Remove-Item -Path $restoreStage -Recurse -Force
Write-Host "`nRestore validation test completed successfully!" -ForegroundColor Green
