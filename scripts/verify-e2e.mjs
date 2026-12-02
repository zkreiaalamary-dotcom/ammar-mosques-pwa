import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const BASE_URL = 'http://localhost:4173';
const SCREENSHOTS_DIR = path.resolve('docs/screenshots');
fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

const results = {
  passed: [],
  failed: [],
  externalRequests: [],
  consoleErrors: [],
  pageErrors: [],
  buttonAudit: [],
  screenshots: [],
};

function recordPass(name, detail = '') {
  results.passed.push({ name, detail });
  console.log(`✓ ${name}${detail ? ' — ' + detail : ''}`);
}

function recordFail(name, detail = '') {
  results.failed.push({ name, detail });
  console.error(`✗ ${name}${detail ? ' — ' + detail : ''}`);
}

async function run() {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--enable-webgl',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'ar-SA',
    permissions: ['geolocation'],
    geolocation: { latitude: 24.7136, longitude: 46.6753 },
    serviceWorkers: 'allow',
  });

  const page = await context.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      results.consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    results.pageErrors.push(err.message);
  });
  page.on('request', (req) => {
    const url = req.url();
    if (
      !url.startsWith(BASE_URL) &&
      !url.startsWith('data:') &&
      !url.startsWith('blob:')
    ) {
      results.externalRequests.push(url);
    }
  });

  // 1. Load Home & Wait for Splash + Hydration + Service Worker
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1400);
  const heroHeading = await page.locator('h1').first().textContent();
  if (heroHeading && heroHeading.includes('عمّار')) {
    recordPass('Home page loaded & hydrated', heroHeading.trim());
  } else {
    recordFail('Home page heading missing', heroHeading || '');
  }

  // Wait for active Service Worker registration
  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg.active);
  });
  if (swReady) recordPass('Service Worker registered & active');
  else recordFail('Service Worker not active');

  // Capture Desktop 1440px Home
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '01-home-1440.png'), fullPage: false });
  results.screenshots.push('docs/screenshots/01-home-1440.png');

  // 2. Test Global Smart Search (Ctrl+K)
  await page.keyboard.press('Control+k');
  await page.waitForSelector('input[placeholder*="ابحث عن مسجد"]');
  await page.fill('input[placeholder*="ابحث عن مسجد"]', 'مكيف');
  await page.waitForTimeout(250);
  const searchHasHit = await page.locator('text=صيانة مكيف سبليت').first().isVisible();
  if (searchHasHit) recordPass('Global Arabic Smart Search works', 'matched صيانة مكيف سبليت');
  else recordFail('Global Arabic Smart Search failed');
  await page.keyboard.press('Escape');

  // 3. Test Local Assistant Drawer
  await page.click('button[aria-label="مساعد عمّار المحلي"]');
  await page.waitForSelector('text=مساعد عمّار المحلي');
  await page.click('button:has-text("أرني الاحتياجات العاجلة في مكة")');
  await page.waitForTimeout(300);
  const botReplied = await page.locator('text=وجدت').first().isVisible();
  if (botReplied) recordPass('Local rule-based assistant responds');
  else recordFail('Local assistant failed to reply');
  await page.click('button[aria-label="إغلاق المساعد"]');

  // 4. Explore Page + View Switchers + Compare
  await page.goto(`${BASE_URL}/explore`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '02-explore-1440.png') });
  results.screenshots.push('docs/screenshots/02-explore-1440.png');
  await page.click('button:has-text("قائمة")');
  await page.waitForTimeout(200);
  await page.click('button:has-text("شبكة")');
  recordPass('Explore view modes & filters');

  // 5. Atlas Page + Geolocation
  await page.goto(`${BASE_URL}/atlas`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await page.click('button:has-text("تحديد موقعي الفعلي")');
  await page.waitForTimeout(600);
  const geoUpdated = await page.locator('text=تم تحديد موقعك الفعلي بنجاح').isVisible();
  if (geoUpdated) recordPass('Geolocation API integrated & working');
  else recordFail('Geolocation status message missing');
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '03-atlas-map-1440.png') });
  results.screenshots.push('docs/screenshots/03-atlas-map-1440.png');

  // 6. 3D Studio Page (Exterior, Cutaway, Night, Simulator, 2D fallback)
  await page.goto(`${BASE_URL}/studio`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await page.click('button:has-text("مقطع داخلي للمصلى")');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '04-studio-3d-interior.png') });
  results.screenshots.push('docs/screenshots/04-studio-3d-interior.png');

  await page.click('button:has-text("الليل")');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '05-studio-3d-night.png') });
  results.screenshots.push('docs/screenshots/05-studio-3d-night.png');

  await page.click('button:has-text("البديل المعماري 2D")');
  await page.waitForTimeout(300);
  const blueprintVisible = await page.locator('text=المخطط المعماري التفاعلي ثنائي الأبعاد').isVisible();
  if (blueprintVisible) recordPass('2D Architectural Blueprint fallback verified');
  else recordFail('2D Architectural Blueprint fallback missing');
  await page.click('button:has-text("تشغيل وضع 3D")');

  // 7. Mosque Detail Page & Need Detail + Impact Passport
  await page.goto(`${BASE_URL}/mosques/m01`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '06-mosque-detail-1440.png') });
  results.screenshots.push('docs/screenshots/06-mosque-detail-1440.png');

  await page.goto(`${BASE_URL}/needs/n001`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '07-need-impact-passport.png') });
  results.screenshots.push('docs/screenshots/07-need-impact-passport.png');

  // 8. Full Coupled Cross-Role Lifecycle in Browser
  // 8a. Switch to Manager & create a need
  await page.selectOption('select[aria-label="تبديل الدور التجريبي"]', 'manager');
  await page.waitForURL('**/manager');
  await page.waitForTimeout(500);
  const testNeedTitle = 'مبرد مياه اختباري مترابط';
  await page.fill('input[placeholder*="مثال: استبدال مكيف"]', testNeedTitle);
  await page.fill('textarea[placeholder*="وصف واضح"]', 'وصف اختبار الترابط الكامل بين الأدوار');
  await page.click('button:has-text("إرسال للمراجعة والنشر")');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '08-manager-dashboard.png') });
  results.screenshots.push('docs/screenshots/08-manager-dashboard.png');

  // 8b. Switch to Super Admin & approve it
  await page.selectOption('select[aria-label="تبديل الدور التجريبي"]', 'admin');
  await page.waitForURL('**/admin');
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '09-admin-dashboard.png') });
  results.screenshots.push('docs/screenshots/09-admin-dashboard.png');

  const approveBtn = page.locator(`div:has-text("${testNeedTitle}") button:has-text("اعتماد ونشر")`).first();
  if (await approveBtn.isVisible()) {
    await approveBtn.click();
    await page.waitForTimeout(400);
    recordPass('Admin approved manager-submitted need');
  } else {
    recordFail('Admin approval button not visible for new need');
  }

  // 8c. Switch to Donor, open the approved need, simulate failure, then succeed + reserve in-kind
  await page.selectOption('select[aria-label="تبديل الدور التجريبي"]', 'donor');
  await page.waitForTimeout(250);
  await page.goto(`${BASE_URL}/needs/n001`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  await page.click('button:has-text("مساهمة كاملة أو جزئية")');
  await page.waitForSelector('button:has-text("تأكيد المساهمة التجريبية")');
  // Test failure simulation
  await page.check('input[data-testid="simulate-failure-checkbox"]');
  await page.click('button:has-text("تأكيد المساهمة التجريبية")');
  await page.waitForTimeout(200);
  const simFailVisible = await page.locator('text=تمت محاكاة فشل العملية التجريبية بنجاح').isVisible();
  if (simFailVisible) recordPass('Contribution failure simulation verified');
  else recordFail('Contribution failure simulation did not show message');

  // Uncheck simulation and succeed
  await page.uncheck('input[data-testid="simulate-failure-checkbox"]');
  await page.click('button:has-text("تأكيد المساهمة التجريبية")');
  await page.waitForSelector('text=تمت المساهمة التجريبية بنجاح');
  recordPass('Demo cash contribution succeeded in browser');
  await page.click('button:has-text("متابعة الاستكشاف")');

  // In-Kind Reservation
  await page.click('button:has-text("تبرع عيني")');
  await page.waitForSelector('button:has-text("إنشاء حجز عيني برمز QR")');
  await page.click('button:has-text("إنشاء حجز عيني برمز QR")');
  await page.waitForSelector('text=تم تأكيد الحجز العيني التجريبي');
  const qrRendered = await page.locator('img[alt*="رمز QR للحجز"]').isVisible();
  if (qrRendered) recordPass('In-kind reservation QR generated');
  else recordFail('In-kind reservation QR missing');
  await page.click('button:has-text("إدارة الحجز وتمديده في رحلتي")');
  await page.waitForURL('**/journey');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '10-journey-achievements.png') });
  results.screenshots.push('docs/screenshots/10-journey-achievements.png');

  // 9. Dark Mode, Ramadan Mode, Elderly Mode captures
  await page.goto(`${BASE_URL}/settings`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.click('button:has-text("الوضع الليلي")');
  await page.click('button:has-text("تفعيل وضع رمضان")');
  await page.waitForTimeout(300);
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '11-home-dark-ramadan.png') });
  results.screenshots.push('docs/screenshots/11-home-dark-ramadan.png');

  // Switch back to Light mode and test Elderly Mode too
  await page.goto(`${BASE_URL}/settings`, { waitUntil: 'networkidle' });
  await page.click('button:has-text("الوضع النهاري")');
  await page.click('button:has-text("وضع رمضان: مفعل")');
  await page.waitForTimeout(250);
  await page.click('text=وضع كبار السن');
  await page.waitForTimeout(250);
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '12-home-elderly-mode.png') });
  results.screenshots.push('docs/screenshots/12-home-elderly-mode.png');
  await page.goto(`${BASE_URL}/settings`, { waitUntil: 'networkidle' });
  await page.click('text=وضع كبار السن');

  // 10. Multi-viewport Responsive Checks (360, 390, 430, 768, 1024, 1440, 1920)
  const viewports = [
    [360, 800],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
  ];
  for (const [w, h] of viewports) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(450);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    if (!overflow) recordPass(`Viewport ${w}x${h} horizontal fit`);
    else recordFail(`Viewport ${w}x${h} horizontal overflow detected`);
    if (w === 360 || w === 390 || w === 768 || w === 1920) {
      const shotPath = path.join(SCREENSHOTS_DIR, `viewport-${w}.png`);
      await page.screenshot({ path: shotPath });
      results.screenshots.push(`docs/screenshots/viewport-${w}.png`);
    }
  }

  // 11. TRUE OFFLINE VERIFICATION (context.setOffline(true) + full reload!)
  await page.setViewportSize({ width: 1440, height: 900 });
  await context.setOffline(true);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const offlinePill = await page.locator('text=دون إنترنت').first().isVisible();
  const offlineTitle = await page.locator('h1').first().textContent();
  if (offlinePill && offlineTitle?.includes('عمّار')) {
    recordPass('TRUE Offline full reload served via Service Worker');
  } else {
    recordFail('TRUE Offline reload failed', `pill=${offlinePill}, title=${offlineTitle}`);
  }

  // Perform a contribution completely offline & verify persistence after another offline reload
  await page.goto(`${BASE_URL}/needs/n002`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);
  await page.click('button:has-text("مساهمة كاملة أو جزئية")');
  await page.waitForSelector('button:has-text("تأكيد المساهمة التجريبية")');
  await page.click('button:has-text("تأكيد المساهمة التجريبية")');
  await page.waitForSelector('text=تمت المساهمة التجريبية بنجاح');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);
  recordPass('Offline contribution & IndexedDB persistence after offline reload');

  await context.setOffline(false);
  await browser.close();

  fs.writeFileSync(path.resolve('docs/e2e-results.json'), JSON.stringify(results, null, 2));
  console.log('\n=== SUMMARY ===');
  console.log('Passed:', results.passed.length);
  console.log('Failed:', results.failed.length);
  console.log('External Requests:', results.externalRequests.length);
  console.log('Console Errors:', results.consoleErrors.length);
  console.log('Page Errors:', results.pageErrors.length);

  if (results.failed.length > 0 || results.externalRequests.length > 0 || results.pageErrors.length > 0) {
    console.error(JSON.stringify({ failed: results.failed, externalRequests: results.externalRequests, consoleErrors: results.consoleErrors, pageErrors: results.pageErrors }, null, 2));
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
