# Hostinger Deployment Packaging Script for InfiKnit Apparel
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  InfiKnit Apparel - Hostinger Build Packager    " -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

# 1. Typecheck
Write-Host "`n[1/5] Running TypeScript verification..." -ForegroundColor Yellow
npm run typecheck
if ($LASTEXITCODE -ne 0) {
    Write-Host "TypeScript compilation failed. Aborting packaging." -ForegroundColor Red
    exit 1
}

# 2. Build Next.js Standalone
Write-Host "`n[2/5] Building standalone Next.js application..." -ForegroundColor Yellow
npm run build --workspace=apps/web
if ($LASTEXITCODE -ne 0) {
    Write-Host "Next.js build failed. Aborting packaging." -ForegroundColor Red
    exit 1
}

# 3. Copy Static Assets to Standalone
Write-Host "`n[3/5] Copying static and public assets..." -ForegroundColor Yellow
Copy-Item -Path "apps/web/public" -Destination "apps/web/.next/standalone/apps/web/public" -Recurse -Force
Copy-Item -Path "apps/web/.next/static" -Destination "apps/web/.next/standalone/apps/web/.next/static" -Recurse -Force

# 4. Prepare Staging Directory
$stageDir = "dist/hostinger-deploy"
if (Test-Path $stageDir) {
    Remove-Item -Path $stageDir -Recurse -Force
}
New-Item -ItemType Directory -Path "$stageDir" -Force | Out-Null
New-Item -ItemType Directory -Path "$stageDir/storage/infiknit_uploads/qr" -Force | Out-Null
New-Item -ItemType Directory -Path "$stageDir/storage/infiknit_uploads/techpacks" -Force | Out-Null
New-Item -ItemType Directory -Path "$stageDir/storage/infiknit_uploads/receipts" -Force | Out-Null

Write-Host "`n[4/5] Assembling deployment payload..." -ForegroundColor Yellow
Copy-Item -Path "apps/web/.next/standalone/*" -Destination "$stageDir/" -Recurse -Force
Copy-Item -Path "packages/database/prisma" -Destination "$stageDir/prisma" -Recurse -Force

# 5. Archive
$zipPath = "dist/infiknit-hostinger-bundle.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
Compress-Archive -Path "$stageDir/*" -DestinationPath $zipPath

Write-Host "`n[5/5] Packaging complete!" -ForegroundColor Green
Write-Host "Artifact: $zipPath" -ForegroundColor Green
Write-Host "Ready to upload to Hostinger Node.js Application Manager." -ForegroundColor Green
