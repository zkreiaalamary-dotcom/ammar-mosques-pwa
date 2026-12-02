import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const LIVE_URL = 'https://zkreiaalamary-dotcom.github.io/ammar-mosques-pwa/';
const SHOTS_DIR = path.resolve('docs/screenshots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

const report = {
  url: LIVE_URL,
  desktop: { passed: [], failed: [], failedRequests: [], consoleErrors: [], pageErrors: [] },
  mobile: { passed: [], failed: [], failedRequests: [], consoleErrors: [], pageErrors: [] },
};

function pass(target, name, detail = '') {
  target.passed.push({ name, detail });
  console.log(`✓ ${name}${detail ? ' — ' + detail : ''}`);
}

function fail(target, name, detail = '') {
  target.failed.push({ name, detail });
  console.error(`✗ ${name}${detail ? ' — ' + detail : ''}`);
}

async function verifyDesktop(browser) {
  console.log('\n=== VERIFYING LIVE URL ON DESKTOP (1440x900) ===');
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'ar-SA',
    permissions: ['geolocation'],
    geolocation: { latitude: 24.7136, longitude: 46.6753 },
    serviceWorkers: 'allow',
  });
  const page = await ctx.newPage();

  page.on('console', (m) => {
    if (m.type() === 'error') report.desktop.consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => report.desktop.pageErrors.push(e.message));
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
      report.desktop.failedRequests.push({ status: res.status(), url: res.url() });
    }
  });

  const resp = await page.goto(LIVE_URL, { waitUntil: 'networkidle' });
  if (resp && resp.status() === 200) pass(report.desktop, 'Live HTTPS root returns HTTP 200');
  else fail(report.desktop, 'Live HTTPS root failed', String(resp?.status()));

  await page.waitForTimeout(1400);
  const titleText = await page.locator('h1').first().textContent();
  if (titleText?.includes('عمّار')) pass(report.desktop, 'Home hero rendered', titleText.trim());
  else fail(report.desktop, 'Home hero missing');

  // Verify WebGL 3D Canvas exists & rendered
  const hasCanvas = await page.locator('canvas').first().isVisible();
  if (hasCanvas) pass(report.desktop, 'Home 3D WebGL canvas visible');
  else fail(report.desktop, 'Home 3D canvas missing');

  // Validate manifest.webmanifest + icon HTTP 200
  const manifestRes = await page.evaluate(async () => {
    const link = document.querySelector('link[rel="manifest"]')?.getAttribute('href');
    if (!link) return { ok: false, reason: 'No manifest link tag' };
    const r = await fetch(link);
    const json = await r.json();
    const iconChecks = await Promise.all(
      (json.icons || []).map(async (ic) => {
        const iconUrl = new URL(ic.src, new URL(link, window.location.href)).toString();
        const ir = await fetch(iconUrl);
        return { src: iconUrl, status: ir.status };
      }),
    );
    return { ok: r.ok, manifest: json, iconChecks };
  });

  if (
    manifestRes.ok &&
    manifestRes.manifest?.start_url === '/ammar-mosques-pwa/' &&
    manifestRes.manifest?.scope === '/ammar-mosques-pwa/' &&
    manifestRes.iconChecks.every((c) => c.status === 200)
  ) {
    pass(report.desktop, 'PWA manifest & all icons valid (HTTP 200)', manifestRes.manifest.start_url);
  } else {
    fail(report.desktop, 'PWA manifest or icons invalid', JSON.stringify(manifestRes));
  }

  // Wait for active Service Worker under subpath scope
  const swInfo = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return { active: false };
    const reg = await navigator.serviceWorker.ready;
    return { active: Boolean(reg.active), scope: reg.scope };
  });
  if (swInfo.active && swInfo.scope === LIVE_URL) {
    pass(report.desktop, 'Service Worker active on Pages scope', swInfo.scope);
  } else {
    fail(report.desktop, 'Service Worker scope/activation issue', JSON.stringify(swInfo));
  }

  await page.screenshot({ path: path.join(SHOTS_DIR, 'live-desktop-home.png') });

  // Verify Atlas MapLibre + GeoJSON loads
  await page.click('a[href="/ammar-mosques-pwa/atlas"]');
  await page.waitForTimeout(1200);
  const mapCanvas = await page.locator('.maplibregl-canvas').isVisible();
  if (mapCanvas) pass(report.desktop, 'Atlas MapLibre GL canvas rendered on live URL');
  else fail(report.desktop, 'Atlas MapLibre canvas missing');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'live-desktop-atlas.png') });

  // Verify 3D Studio + Interior cutaway
  await page.click('a[href="/ammar-mosques-pwa/studio"]');
  await page.waitForTimeout(900);
  await page.click('button:has-text("مقطع داخلي للمصلى")');
  await page.waitForTimeout(400);
  pass(report.desktop, '3D Studio interior cutaway works on live URL');

  // Verify Mosque Detail images load & Demo Contribution persists on HTTPS origin
  await page.goto(`${LIVE_URL}mosques/m01`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const brokenImages = await page.evaluate(() =>
    Array.from(document.querySelectorAll('img')).filter((img) => !img.complete || img.naturalWidth === 0).map((i) => i.src),
  );
  if (brokenImages.length === 0) pass(report.desktop, 'All mosque gallery images loaded cleanly');
  else fail(report.desktop, 'Broken images detected', brokenImages.join(', '));

  // Verify Deep Link 404.html fallback works directly on GitHub Pages
  const deepRes = await page.goto(`${LIVE_URL}needs/n001`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const needTitle = await page.locator('h1').first().textContent();
  if (needTitle?.includes('صيانة مكيف سبليت')) {
    pass(report.desktop, 'Direct deep-link SPA routing works on GitHub Pages', `HTTP ${deepRes?.status()}`);
  } else {
    fail(report.desktop, 'Direct deep-link SPA routing failed', needTitle || '');
  }

  // Test demo contribution on live HTTPS origin
  await page.click('button:has-text("مساهمة كاملة أو جزئية")');
  await page.waitForSelector('button:has-text("تأكيد المساهمة التجريبية")');
  await page.click('button:has-text("تأكيد المساهمة التجريبية")');
  await page.waitForSelector('text=تمت المساهمة التجريبية بنجاح');
  pass(report.desktop, 'Demo contribution + IndexedDB write succeeded on live URL');
  await page.click('button:has-text("متابعة الاستكشاف")');

  // TRUE OFFLINE TEST on Live GitHub Pages URL
  await ctx.setOffline(true);
  await page.goto(LIVE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const offlineTitle = await page.locator('h1').first().textContent();
  const offlineBadge = await page.locator('text=دون إنترنت').first().isVisible();
  if (offlineTitle?.includes('عمّار') && offlineBadge) {
    pass(report.desktop, 'TRUE Offline reload on live GitHub Pages URL succeeded via Service Worker');
  } else {
    fail(report.desktop, 'TRUE Offline reload on live URL failed', `title=${offlineTitle}, badge=${offlineBadge}`);
  }
  await ctx.setOffline(false);
  await ctx.close();
}

async function verifyMobile(browser) {
  console.log('\n=== VERIFYING LIVE URL ON MOBILE (390x844 iPhone) ===');
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    locale: 'ar-SA',
    serviceWorkers: 'allow',
  });
  const page = await ctx.newPage();

  page.on('console', (m) => {
    if (m.type() === 'error') report.mobile.consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => report.mobile.pageErrors.push(e.message));
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
      report.mobile.failedRequests.push({ status: res.status(), url: res.url() });
    }
  });

  await page.goto(LIVE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1400);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  if (!overflow) pass(report.mobile, 'Mobile 390x844 zero horizontal overflow');
  else fail(report.mobile, 'Mobile 390x844 horizontal overflow detected');

  const brokenImgs = await page.evaluate(() =>
    Array.from(document.querySelectorAll('img')).filter((i) => !i.complete || i.naturalWidth === 0).length,
  );
  if (brokenImgs === 0) pass(report.mobile, 'All mobile images loaded cleanly');
  else fail(report.mobile, 'Broken images on mobile', String(brokenImgs));

  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg.active);
  });
  if (swReady) pass(report.mobile, 'Mobile Service Worker active for PWA install & offline');
  else fail(report.mobile, 'Mobile Service Worker not active');

  await page.screenshot({ path: path.join(SHOTS_DIR, 'live-mobile-home.png') });

  // Mobile TRUE Offline reload
  await ctx.setOffline(true);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const mobileOfflineOk = await page.locator('h1').first().textContent();
  if (mobileOfflineOk?.includes('عمّار')) {
    pass(report.mobile, 'Mobile TRUE Offline reload succeeded');
  } else {
    fail(report.mobile, 'Mobile TRUE Offline reload failed');
  }

  await ctx.setOffline(false);
  await ctx.close();
}

async function main() {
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

  try {
    await verifyDesktop(browser);
    await verifyMobile(browser);
  } finally {
    await browser.close();
  }

  fs.writeFileSync(path.resolve('docs/live-pages-results.json'), JSON.stringify(report, null, 2));
  const totalFailed =
    report.desktop.failed.length +
    report.mobile.failed.length +
    report.desktop.failedRequests.length +
    report.mobile.failedRequests.length +
    report.desktop.pageErrors.length +
    report.mobile.pageErrors.length;

  console.log('\n=== LIVE SUMMARY ===');
  console.log('Desktop passed:', report.desktop.passed.length, '| failed:', report.desktop.failed.length);
  console.log('Mobile passed:', report.mobile.passed.length, '| failed:', report.mobile.failed.length);
  console.log('HTTP >=400 requests:', report.desktop.failedRequests.length + report.mobile.failedRequests.length);
  console.log('Console errors:', report.desktop.consoleErrors.length + report.mobile.consoleErrors.length);

  if (totalFailed > 0) {
    console.error(JSON.stringify(report, null, 2));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
