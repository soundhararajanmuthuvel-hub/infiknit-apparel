# Production Deployment Guide: Hostinger Business Web Hosting
**Client:** InfiKnit Apparel  
**Delivered by:** MSR Solutions  
**Target Environment:** Hostinger Business Web Hosting (LiteSpeed / Phusion Passenger Node.js Manager)  
**Architecture:** Unified Next.js 14 Standalone App (`output: 'standalone'`) with MySQL 8.x and Private Local File Storage.

---

## 1. Hosting Environment Prerequisites

1. **Hostinger Business Web Hosting Plan:**
   - Active domain: `infiknitapparel.in` with Free Let's Encrypt SSL installed and enforced (HTTPS).
   - Node.js Application Manager enabled (hPanel > *Websites* > *Node.js*).
   - MySQL database provisioned in hPanel > *Databases* > *Management*.
   - SSH access enabled in hPanel > *Advanced* > *SSH Access*.

2. **Server Specifications & Limits:**
   - **RAM Ceiling:** 1.5 GB
   - **CPU:** 1 Core (100%)
   - **Process Model:** Single-process unified Node.js standalone daemon managed by Phusion Passenger.

---

## 2. Environment Variables Configuration

Create `.env` in the root application directory on Hostinger (outside public web access):

```env
# Application Runtime
NODE_ENV=production
PORT=3000
NEXT_PUBLIC_APP_URL=https://infiknitapparel.in

# Hostinger MySQL Database Connection
# Format: mysql://<USER>:<PASSWORD>@localhost:3306/<DATABASE_NAME>
DATABASE_URL="mysql://u123456789_infiknit:YourStrongPassword2026!@localhost:3306/u123456789_apparel"

# Security & Session Authentication
JWT_SECRET="generate-a-64-character-random-hex-string-for-production"
JWT_REFRESH_SECRET="generate-a-second-64-character-random-hex-string"
COOKIE_SECURE=true
COOKIE_SAME_SITE=lax

# Persistent Private Upload Storage (outside public_html)
STORAGE_DIR="/home/u123456789/storage/infiknit_uploads"

# Hostinger Mailbox SMTP Credentials (For Invoices & Notifications)
SMTP_HOST="smtp.hostinger.com"
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER="notifications@infiknitapparel.in"
SMTP_PASSWORD="YourSecureEmailPassword2026!"
SMTP_FROM="InfiKnit Apparel <notifications@infiknitapparel.in>"
```

> [!IMPORTANT]
> **Zero Payment Secrets in `.env`**: Under Addendum A (UPI QR only), do NOT include any Razorpay, Cashfree, or Stripe keys.

---

## 3. Packaging & Upload Instructions

### Step 1: Build & Package Locally
Execute the automated packager:
```powershell
powershell -File scripts/package-hostinger.ps1
```
This produces `dist/infiknit-hostinger-bundle.zip`.

### Step 2: Upload via SCP / SSH
```bash
scp dist/infiknit-hostinger-bundle.zip u123456789@infiknitapparel.in:/home/u123456789/app/
```

### Step 3: Extract & Configure on Server
Connect via SSH:
```bash
ssh u123456789@infiknitapparel.in
cd /home/u123456789/app
unzip -o infiknit-hostinger-bundle.zip
```

### Step 4: Run Migrations & Initial Seed
```bash
# Push schema to Hostinger MySQL database
npx prisma db push --schema=prisma/schema.prisma

# Seed reference data (Roles, Permissions, Settings, and initial Admin)
# Zero QR or UPI ID is seeded; admin uploads live credentials in Payment Settings.
npx prisma db seed
```

### Step 5: Start Node.js Application in hPanel
1. In hPanel, go to **Websites** > **Manage** > **Node.js**.
2. Set **Application root**: `/home/u123456789/app`
3. Set **Application startup file**: `server.js`
4. Set **Node.js version**: `20.x` or `22.x`
5. Click **Restart Application**.

---

## 4. Rollback Protocol

If a release needs to be rolled back:
1. Locate previous backup in `/home/u123456789/backups/`.
2. Extract previous release bundle over application directory:
   ```bash
   unzip -o /home/u123456789/backups/infiknit-backup-PREVIOUS.zip -d /home/u123456789/app/
   ```
3. Restart the Node.js application in hPanel.
