import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  ({ chromium } = require("/tmp/pw-test/node_modules/playwright"));
}

const OUT_DIR = "/home/arafat-nill/Desktop/Mishtibag/mishtibag-Client/out";
const SHOT_DIR =
  process.env.SHOT_DIR ||
  "/home/arafat-nill/.gemini/antigravity/brain/e7bc4d41-4cf9-49a4-acd5-ba1e0ae75250/scratch/verified";
fs.mkdirSync(SHOT_DIR, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};

function startStaticServer(port = 3000) {
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || "/").split("?")[0];
    let filePath = path.join(OUT_DIR, cleanUrl);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }
    if (!fs.existsSync(filePath)) {
      const htmlTry = `${filePath}.html`;
      if (fs.existsSync(htmlTry)) filePath = htmlTry;
      else filePath = path.join(OUT_DIR, "404.html");
    }
    const ext = path.extname(filePath);
    res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(port, "localhost", () => resolve(server));
  });
}

const MOBILE_VIEWPORTS = [
  {
    name: "320x568",
    width: 320,
    height: 568,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  },
  {
    name: "360x640",
    width: 360,
    height: 640,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  },
  {
    name: "390x844",
    width: 390,
    height: 844,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  },
  {
    name: "412x915",
    width: 412,
    height: 915,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  },
  {
    name: "844x390-landscape",
    width: 844,
    height: 390,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  },
];

const DESKTOP_VIEWPORTS = [
  {
    name: "1280x800",
    width: 1280,
    height: 800,
    isMobile: false,
    hasTouch: false,
    deviceScaleFactor: 1,
  },
  {
    name: "1920x1080",
    width: 1920,
    height: 1080,
    isMobile: false,
    hasTouch: false,
    deviceScaleFactor: 1,
  },
];

async function assertNoHorizontalOverflow(page, label) {
  const { scrollW, clientW } = await page.evaluate(() => ({
    scrollW:
      document.scrollingElement?.scrollWidth ||
      document.documentElement.scrollWidth,
    clientW: window.innerWidth,
  }));
  assert.ok(
    scrollW <= clientW + 1,
    `${label}: horizontal overflow scrollW=${scrollW} > clientW=${clientW}`,
  );
}

async function assertOverlayBounds(
  page,
  selector,
  { expectCentered = false, checkMidAnim = true, label },
) {
  const phases = checkMidAnim ? ["mid-anim", "settled"] : ["settled"];
  for (const phase of phases) {
    if (phase === "settled") await page.waitForTimeout(280);
    const box = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
        vw: window.innerWidth,
        vh: window.innerHeight,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
      };
    }, selector);

    assert.ok(box, `${label} (${phase}): overlay not found (${selector})`);
    assert.ok(box.left >= -0.5, `${label} (${phase}): left=${box.left} < 0`);
    assert.ok(box.top >= -0.5, `${label} (${phase}): top=${box.top} < 0`);
    assert.ok(
      box.right <= box.vw + 0.5,
      `${label} (${phase}): right=${box.right} > vw=${box.vw}`,
    );
    assert.ok(
      box.bottom <= box.vh + 0.5,
      `${label} (${phase}): bottom=${box.bottom} > vh=${box.vh}`,
    );

    if (expectCentered) {
      const centerX = (box.left + box.right) / 2;
      const vwCenter = box.vw / 2;
      assert.ok(
        Math.abs(centerX - vwCenter) <= 2,
        `${label} (${phase}): not horizontally centered (centerX=${centerX}, vwCenter=${vwCenter})`,
      );
    }
  }
}

async function assertFloatingButtons(
  page,
  { vpName, isProductPage, hasConsent },
) {
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.waitForTimeout(300);

  const res = await page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const sticky = document.querySelector(".fixed.inset-x-0.bottom-0");
    const stickyR =
      sticky && getComputedStyle(sticky).display !== "none"
        ? sticky.getBoundingClientRect()
        : null;
    const consent = document.querySelector("aside[aria-label]");
    const consentR = consent ? consent.getBoundingClientRect() : null;

    const btns = Array.from(
      document.querySelectorAll(
        ".no-print.fixed.right-4 a, .no-print.fixed.right-4 button",
      ),
    )
      .filter((el) => {
        const cs = getComputedStyle(el);
        return (
          cs.display !== "none" &&
          cs.visibility !== "hidden" &&
          cs.opacity !== "0"
        );
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const hit = document.elementFromPoint(cx, cy);
        return {
          tag: el.tagName,
          ariaLabel: el.getAttribute("aria-label"),
          href: el.getAttribute("href"),
          target: el.getAttribute("target"),
          rel: el.getAttribute("rel"),
          r: {
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
            w: r.width,
            h: r.height,
          },
          hitOk: hit === el || el.contains(hit),
          hitTag: hit?.tagName,
        };
      });

    return {
      vw,
      vh,
      stickyR: stickyR ? { top: stickyR.top, bottom: stickyR.bottom } : null,
      consentR: consentR
        ? { top: consentR.top, bottom: consentR.bottom }
        : null,
      btns,
    };
  });

  const expectedCount = vpName.includes("landscape") ? 2 : 3;
  assert.equal(
    res.btns.length,
    expectedCount,
    `${vpName} product=${isProductPage} consent=${hasConsent}: expected ${expectedCount} visible floating buttons, got ${res.btns.length}`,
  );

  for (let i = 0; i < res.btns.length; i++) {
    const b = res.btns[i];
    assert.ok(
      b.r.left >= 0 &&
        b.r.top >= 0 &&
        b.r.right <= res.vw &&
        b.r.bottom <= res.vh,
      `${vpName}: button ${b.ariaLabel} outside viewport: ${JSON.stringify(b.r)}`,
    );
    assert.ok(
      b.hitOk,
      `${vpName}: button ${b.ariaLabel} blocked from hit-test (hitTag=${b.hitTag}, rect=${JSON.stringify(b.r)})`,
    );
    if (res.stickyR) {
      assert.ok(
        b.r.bottom <= res.stickyR.top + 0.5,
        `${vpName}: button ${b.ariaLabel} overlaps sticky bar`,
      );
    }
    if (res.consentR) {
      assert.ok(
        b.r.bottom <= res.consentR.top + 0.5,
        `${vpName}: button ${b.ariaLabel} overlaps consent banner`,
      );
    }
    if (i > 0) {
      assert.ok(
        res.btns[i - 1].r.bottom <= b.r.top + 0.5,
        `${vpName}: floating buttons overlap each other`,
      );
    }
  }

  const waBtn = res.btns[res.btns.length - 1];
  assert.ok(
    waBtn.href?.startsWith("https://wa.me/"),
    `WhatsApp href invalid: ${waBtn.href}`,
  );
  assert.equal(waBtn.target, "_blank");
  assert.ok(waBtn.rel?.includes("noopener"));
  if (isProductPage) {
    assert.ok(
      decodeURIComponent(waBtn.href).includes("/products/"),
      "Product WhatsApp link must include page URL",
    );
  }
}

async function loginAdmin(page, baseUrl) {
  const email = process.env.ADMIN_EMAIL || "";
  const password = process.env.ADMIN_PASSWORD || "";
  if (!email || !password)
    throw new Error("ADMIN_EMAIL/ADMIN_PASSWORD required");
  await page.goto(`${baseUrl}/admin/login/`, { waitUntil: "networkidle" });
  await page.fill('input[type="email"], input[name="email"]', email);
  await page.fill('input[type="password"], input[name="password"]', password);
  await Promise.all([
    page
      .waitForURL((u) => !u.pathname.includes("login"), { timeout: 15000 })
      .catch(() => {}),
    page.click('button[type="submit"]'),
  ]);
  await page.waitForTimeout(800);
}

async function testMobileViewport(browser, baseUrl, vp, reducedMotion = false) {
  console.log(`\n--- Testing ${vp.name} (reducedMotion=${reducedMotion}) ---`);
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.isMobile,
    hasTouch: vp.hasTouch,
    deviceScaleFactor: vp.deviceScaleFactor,
    reducedMotion: reducedMotion ? "reduce" : "no-preference",
  });
  const page = await context.newPage();

  try {
    // 1. Product page with Consent Banner visible
    await page.goto(`${baseUrl}/products/pure-khejur-patali-gur/`, {
      waitUntil: "networkidle",
    });
    await page.waitForTimeout(500);
    await assertNoHorizontalOverflow(page, `${vp.name} product`);
    await assertFloatingButtons(page, {
      vpName: vp.name,
      isProductPage: true,
      hasConsent: true,
    });
    if (!reducedMotion && (vp.name === "360x640" || vp.name === "390x844")) {
      await page.screenshot({
        path: path.join(SHOT_DIR, `product-consent-${vp.name}.png`),
      });
    }

    // Dismiss Consent Banner & re-verify Product page FloatingActions
    const acceptBtn = page.locator("aside[aria-label] button").last();
    if (await acceptBtn.isVisible().catch(() => false)) {
      await acceptBtn.click();
      await page.waitForTimeout(300);
    }
    await assertFloatingButtons(page, {
      vpName: vp.name,
      isProductPage: true,
      hasConsent: false,
    });
    if (!reducedMotion && (vp.name === "360x640" || vp.name === "390x844")) {
      await page.screenshot({
        path: path.join(SHOT_DIR, `product-noconsent-${vp.name}.png`),
      });
    }

    // 2. Home page + MobileMenu + CartDrawer
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    await assertNoHorizontalOverflow(page, `${vp.name} home`);
    await assertFloatingButtons(page, {
      vpName: vp.name,
      isProductPage: false,
      hasConsent: false,
    });

    const menuTrigger = page.locator('button[aria-label="মেনু খুলুন"]');
    if (await menuTrigger.isVisible().catch(() => false)) {
      await menuTrigger.click();
      await assertOverlayBounds(page, '[data-slot="sheet-content"]', {
        checkMidAnim: false,
        label: `${vp.name} MobileMenu`,
      });
      if (!reducedMotion && vp.name === "360x640") {
        await page.screenshot({
          path: path.join(SHOT_DIR, `mobile-menu-${vp.name}.png`),
        });
      }
      await page.keyboard.press("Escape");
      await page.waitForTimeout(220);
    }

    const cartBtn = page
      .locator(
        'header button[aria-label*="কার্ট"], header button:has(svg.lucide-shopping-bag)',
      )
      .first();
    if (await cartBtn.isVisible().catch(() => false)) {
      await cartBtn.click();
      await assertOverlayBounds(page, '[data-slot="sheet-content"]', {
        checkMidAnim: false,
        label: `${vp.name} CartDrawer`,
      });
      if (!reducedMotion && vp.name === "360x640") {
        await page.screenshot({
          path: path.join(SHOT_DIR, `cart-drawer-${vp.name}.png`),
        });
      }
      await page.keyboard.press("Escape");
      await page.waitForTimeout(220);
    }

    // 3. Shop page Filter Sheet + Sort Select
    await page.goto(`${baseUrl}/shop/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    await assertNoHorizontalOverflow(page, `${vp.name} shop`);
    const filterBtn = page
      .locator("button", { hasText: /ফিল্টার|Filter/i })
      .first();
    if (await filterBtn.isVisible().catch(() => false)) {
      await filterBtn.click();
      await assertOverlayBounds(page, '[data-slot="sheet-content"]', {
        checkMidAnim: false,
        label: `${vp.name} ShopFilterSheet`,
      });
      await page.keyboard.press("Escape");
      await page.waitForTimeout(220);
    }
    const sortTrigger = page.locator('[data-slot="select-trigger"]').first();
    if (await sortTrigger.isVisible().catch(() => false)) {
      await sortTrigger.click();
      await page.waitForTimeout(100);
      await assertOverlayBounds(page, '[data-slot="select-content"]', {
        checkMidAnim: false,
        label: `${vp.name} ShopSortSelect`,
      });
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
    }

    // 4. Cart & Checkout pages
    await page.goto(`${baseUrl}/cart/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    await assertNoHorizontalOverflow(page, `${vp.name} cart`);
    await assertFloatingButtons(page, {
      vpName: vp.name,
      isProductPage: false,
      hasConsent: false,
    });

    await page.goto(`${baseUrl}/checkout/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    await assertNoHorizontalOverflow(page, `${vp.name} checkout`);
    const checkoutFloats = await page
      .locator(".no-print.fixed.right-4 a")
      .count();
    assert.equal(
      checkoutFloats,
      0,
      `${vp.name} checkout: FloatingActions must be hidden`,
    );

    // 5. Admin Orders + Order Details Dialog + Order Status Select inside Dialog
    await loginAdmin(page, baseUrl);
    await page.goto(`${baseUrl}/admin/orders/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    await assertNoHorizontalOverflow(page, `${vp.name} admin-orders`);

    const detailsBtn = page
      .locator("button", { hasText: /বিস্তারিত|Details/i })
      .first();
    if (await detailsBtn.isVisible().catch(() => false)) {
      await detailsBtn.click();
      await page.waitForTimeout(30);
      await assertOverlayBounds(page, '[data-slot="dialog-content"]', {
        expectCentered: true,
        label: `${vp.name} OrderDetailsDialog`,
      });
      await page.waitForTimeout(900);
      await assertOverlayBounds(page, '[data-slot="dialog-content"]', {
        expectCentered: true,
        label: `${vp.name} OrderDetailsDialog-Loaded`,
      });
      if (!reducedMotion && (vp.name === "360x640" || vp.name === "390x844")) {
        await page.screenshot({
          path: path.join(SHOT_DIR, `admin-order-dialog-${vp.name}.png`),
        });
      }
      const innerSelect = page
        .locator('[data-slot="dialog-content"] [data-slot="select-trigger"]')
        .first();
      if (await innerSelect.isVisible().catch(() => false)) {
        await innerSelect.click();
        await page.waitForTimeout(100);
        await assertOverlayBounds(page, '[data-slot="select-content"]', {
          checkMidAnim: false,
          label: `${vp.name} DialogInnerSelect`,
        });
        await page.keyboard.press("Escape");
      }
      await page.keyboard.press("Escape");
      await page.waitForTimeout(220);
    }

    // 6. Admin Products: Filter Sheet + Product Editor Dialog + Delete AlertDialog
    await page.goto(`${baseUrl}/admin/products/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    await assertNoHorizontalOverflow(page, `${vp.name} admin-products`);
    const prodFilterBtn = page
      .locator("button", { hasText: /ফিল্টার|Filter/i })
      .first();
    if (await prodFilterBtn.isVisible().catch(() => false)) {
      await prodFilterBtn.click();
      await assertOverlayBounds(page, '[data-slot="sheet-content"]', {
        checkMidAnim: false,
        label: `${vp.name} ProdFilterBottomSheet`,
      });
      await page.keyboard.press("Escape");
      await page.waitForTimeout(220);
    }
    const editProdBtn = page
      .locator("button:visible", { hasText: /সম্পাদনা|Edit/i })
      .or(
        page.locator(
          'button:visible[aria-label*="সম্পাদনা"], button:visible[aria-label*="Edit"]',
        ),
      )
      .first();
    assert.ok(
      await editProdBtn.isVisible(),
      `${vp.name} Product Edit button should be visible`,
    );
    await editProdBtn.click();
    await assertOverlayBounds(page, '[data-slot="dialog-content"]', {
      expectCentered: true,
      label: `${vp.name} ProductEditorDialog`,
    });
    if (!reducedMotion && vp.name === "360x640") {
      await page.screenshot({
        path: path.join(SHOT_DIR, `admin-product-dialog-${vp.name}.png`),
      });
    }
    await page.keyboard.press("Escape");
    await page.waitForTimeout(220);

    const delProdBtn = page
      .locator("button:visible", { hasText: /মুছে ফেলুন|Delete/i })
      .or(
        page.locator(
          'button:visible[aria-label*="মুছে"], button:visible[aria-label*="Delete"]',
        ),
      )
      .first();
    assert.ok(
      await delProdBtn.isVisible(),
      `${vp.name} Product Delete button should be visible`,
    );
    await delProdBtn.click();
    await assertOverlayBounds(page, '[data-slot="alert-dialog-content"]', {
      expectCentered: true,
      label: `${vp.name} ProductDeleteAlertDialog`,
    });
    if (!reducedMotion && vp.name === "360x640") {
      await page.screenshot({
        path: path.join(SHOT_DIR, `admin-alert-dialog-${vp.name}.png`),
      });
    }
    await page.keyboard.press("Escape");
    await page.waitForTimeout(220);

    // 7. Admin Settings?tab=banners Dialog
    await page.goto(`${baseUrl}/admin/settings/?tab=banners`, {
      waitUntil: "networkidle",
    });
    await page.waitForTimeout(800);
    await assertNoHorizontalOverflow(page, `${vp.name} admin-banners`);
    const addBannerBtn = page
      .locator("button", { hasText: /নতুন ব্যানার|Add Banner/i })
      .first();
    if (await addBannerBtn.isVisible().catch(() => false)) {
      await addBannerBtn.click();
      await assertOverlayBounds(page, '[data-slot="dialog-content"]', {
        expectCentered: true,
        label: `${vp.name} BannerDialog`,
      });
      await page.keyboard.press("Escape");
    }

    console.log(`PASS ${vp.name} (reducedMotion=${reducedMotion})`);
  } finally {
    await context.close();
  }
}

async function testDesktopViewport(browser, baseUrl, vp) {
  console.log(`\n--- Testing Desktop ${vp.name} ---`);
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: false,
    hasTouch: false,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  try {
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    await assertNoHorizontalOverflow(page, `${vp.name} home`);
    const acceptBtn = page.locator("aside[aria-label] button").last();
    if (await acceptBtn.isVisible().catch(() => false)) {
      await acceptBtn.click();
      await page.waitForTimeout(200);
    }
    await assertFloatingButtons(page, {
      vpName: vp.name,
      isProductPage: false,
      hasConsent: false,
    });

    await loginAdmin(page, baseUrl);
    await page.goto(`${baseUrl}/admin/orders/`, { waitUntil: "networkidle" });
    const detailsBtn = page
      .locator("button:visible", { hasText: /বিস্তারিত|Details/i })
      .first();
    await detailsBtn
      .waitFor({ state: "visible", timeout: 15000 })
      .catch(() => {});
    if (await detailsBtn.isVisible().catch(() => false)) {
      await detailsBtn.click();
      await page.waitForTimeout(600);
      await assertOverlayBounds(page, '[data-slot="dialog-content"]', {
        expectCentered: true,
        label: `${vp.name} OrderDetailsDialog`,
      });
      if (vp.name === "1280x800") {
        await page.screenshot({
          path: path.join(SHOT_DIR, `desktop-order-dialog-1280x800.png`),
        });
      }
      await page.keyboard.press("Escape");
    }
    console.log(`PASS Desktop ${vp.name}`);
  } finally {
    await context.close();
  }
}

async function run() {
  let localServer = null;
  const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
  if (!process.env.TEST_BASE_URL) {
    localServer = await startStaticServer(3000);
    console.log("Serving static out/ on http://localhost:3000");
  } else {
    console.log(`Testing remote/custom baseUrl: ${baseUrl}`);
  }

  const browser = await chromium.launch({ headless: true });
  try {
    for (const vp of MOBILE_VIEWPORTS) {
      await testMobileViewport(browser, baseUrl, vp, false);
    }
    await testMobileViewport(browser, baseUrl, MOBILE_VIEWPORTS[1], true);

    for (const vp of DESKTOP_VIEWPORTS) {
      await testDesktopViewport(browser, baseUrl, vp);
    }
    console.log("\nALL PLAYWRIGHT MOBILE & DESKTOP CHECKS PASSED!");
  } finally {
    await browser.close();
    if (localServer) localServer.close();
  }
}

run().catch((err) => {
  console.error("VERIFICATION FAILED:", err);
  process.exit(1);
});
