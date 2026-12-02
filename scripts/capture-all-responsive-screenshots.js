const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const { PrismaClient } = require('@prisma/client');

const ARTIFACT_DIR = 'C:\\Users\\dines\\.gemini\\antigravity\\brain\\989bddb1-e86c-4694-a7f0-66d27b06df80';
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE_URL = 'http://localhost:3001';

const prisma = new PrismaClient();

const viewports = [
  { name: '375', width: 375, height: 812, isMobile: true },
  { name: '768', width: 768, height: 1024, isMobile: false },
  { name: '1280', width: 1280, height: 800, isMobile: false }
];

async function main() {
  console.log('================================================================');
  console.log('  CAPTURING ALL 12 RESPONSIVE SCREENSHOTS');
  console.log('================================================================\n');

  // Ensure customer Karan Mehra is approved for dashboard testing
  const karan = await prisma.user.findUnique({
    where: { email: 'karan@zenithapparel.in' },
    include: { business: true }
  });

  if (karan && karan.business) {
    await prisma.business.update({
      where: { id: karan.business.id },
      data: { verificationStatus: 'APPROVED', verifiedAt: new Date() }
    });
    await prisma.user.update({
      where: { id: karan.id },
      data: { isEmailVerified: true, isActive: true }
    });
    console.log('✓ Prepared approved customer account: karan@zenithapparel.in\n');
  }

  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
  });

  // --------------------------------------------------------------------------
  // 1. HOMEPAGE SCREENSHOTS (375, 768, 1280)
  // --------------------------------------------------------------------------
  console.log('>>> [1/4] Capturing Homepage (/) with Tailwind CSS & Brand Logo...');
  for (const vp of viewports) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height, isMobile: vp.isMobile });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1000));

    const outPath = path.join(ARTIFACT_DIR, `home_${vp.name}.png`);
    await page.screenshot({ path: outPath, fullPage: true });
    console.log(`  ✓ Saved home_${vp.name}.png [${vp.width}x${vp.height}]`);
    await page.close();
  }

  // --------------------------------------------------------------------------
  // 2. CATALOGUE PAGE SCREENSHOTS (375, 768, 1280)
  // --------------------------------------------------------------------------
  console.log('\n>>> [2/4] Capturing Catalogue (/catalogue/sample)...');
  for (const vp of viewports) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height, isMobile: vp.isMobile });
    await page.goto(`${BASE_URL}/catalogue/sample`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1000));

    const outPath = path.join(ARTIFACT_DIR, `catalogue_${vp.name}.png`);
    await page.screenshot({ path: outPath, fullPage: true });
    console.log(`  ✓ Saved catalogue_${vp.name}.png [${vp.width}x${vp.height}]`);
    await page.close();
  }

  // --------------------------------------------------------------------------
  // 3. ADMIN DASHBOARD SCREENSHOTS (375, 768, 1280)
  // --------------------------------------------------------------------------
  console.log('\n>>> [3/4] Authenticating & Capturing Admin Dashboard (/admin)...');
  const adminLoginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Origin': BASE_URL },
    body: JSON.stringify({
      email: 'admin@infiknitapparel.in',
      password: 'ChangeThisSecurePassword2026!'
    })
  });
  const adminCookies = adminLoginRes.headers.get('set-cookie') || '';
  const adminTokenMatch = adminCookies.match(/infiknit_access_token=([^;]+)/);
  const adminToken = adminTokenMatch ? adminTokenMatch[1] : '';

  const adminPage = await browser.newPage();
  if (adminToken) {
    await adminPage.setCookie({
      name: 'infiknit_access_token',
      value: adminToken,
      domain: 'localhost',
      path: '/'
    });
  }

  for (const vp of viewports) {
    await adminPage.setViewport({ width: vp.width, height: vp.height, isMobile: vp.isMobile });
    await adminPage.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1000));

    const outPath = path.join(ARTIFACT_DIR, `admin_${vp.name}.png`);
    await adminPage.screenshot({ path: outPath, fullPage: true });
    console.log(`  ✓ Saved admin_${vp.name}.png [${vp.width}x${vp.height}]`);
  }
  await adminPage.close();

  // --------------------------------------------------------------------------
  // 4. CUSTOMER PORTAL DASHBOARD SCREENSHOTS (375, 768, 1280)
  // --------------------------------------------------------------------------
  console.log('\n>>> [4/4] Authenticating & Capturing Customer Dashboard (/dashboard)...');
  const customerLoginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Origin': BASE_URL },
    body: JSON.stringify({
      email: 'karan@zenithapparel.in',
      password: 'Password@123'
    })
  });
  const customerCookies = customerLoginRes.headers.get('set-cookie') || '';
  const customerTokenMatch = customerCookies.match(/infiknit_access_token=([^;]+)/);
  const customerToken = customerTokenMatch ? customerTokenMatch[1] : '';

  const customerPage = await browser.newPage();
  if (customerToken) {
    await customerPage.setCookie({
      name: 'infiknit_access_token',
      value: customerToken,
      domain: 'localhost',
      path: '/'
    });
  }

  for (const vp of viewports) {
    await customerPage.setViewport({ width: vp.width, height: vp.height, isMobile: vp.isMobile });
    await customerPage.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1000));

    const outPath = path.join(ARTIFACT_DIR, `customer_${vp.name}.png`);
    await customerPage.screenshot({ path: outPath, fullPage: true });
    console.log(`  ✓ Saved customer_${vp.name}.png [${vp.width}x${vp.height}]`);
  }
  await customerPage.close();

  // --------------------------------------------------------------------------
  // 5. SHOP BROWSE PAGE SCREENSHOTS (375, 768, 1280)
  // --------------------------------------------------------------------------
  console.log('\n>>> [5/6] Capturing Shop Browse Page (/shop)...');
  for (const vp of viewports) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height, isMobile: vp.isMobile });
    await page.goto(`${BASE_URL}/shop`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1000));

    const outPath = path.join(ARTIFACT_DIR, `shop_${vp.name}.png`);
    await page.screenshot({ path: outPath, fullPage: true });
    console.log(`  ✓ Saved shop_${vp.name}.png [${vp.width}x${vp.height}]`);
    await page.close();
  }

  // --------------------------------------------------------------------------
  // 6. LOGIN PAGE SCREENSHOTS (375, 768, 1280)
  // --------------------------------------------------------------------------
  console.log('\n>>> [6/6] Capturing Login Split-Screen (/login)...');
  for (const vp of viewports) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height, isMobile: vp.isMobile });
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1000));

    const outPath = path.join(ARTIFACT_DIR, `login_${vp.name}.png`);
    await page.screenshot({ path: outPath, fullPage: true });
    console.log(`  ✓ Saved login_${vp.name}.png [${vp.width}x${vp.height}]`);
    await page.close();
  }

  await browser.close();

  console.log('\n================================================================');
  console.log('  ALL 12 SCREENSHOTS CAPTURED WITH STYLES AND ASSETS!');
  console.log('================================================================');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
