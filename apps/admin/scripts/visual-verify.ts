import { chromium, type Page } from "playwright";
import * as fs from "node:fs";
import * as path from "node:path";

const BASE_URL = process.env.ADMIN_URL ?? "http://localhost:3001";

const VIEWPORTS = [
  { name: "360x800", width: 360, height: 800 },
  { name: "390x844", width: 390, height: 844 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "1440x900", width: 1440, height: 900 },
  { name: "1920x1080", width: 1920, height: 1080 },
];

const THEMES = ["light", "dark"] as const;

async function setTheme(page: Page, theme: "light" | "dark") {
  await page.evaluate((t) => {
    window.localStorage.setItem("food-rescue-admin-theme-v2", t);
    window.localStorage.setItem("sirkula-admin-theme", t);
    document.documentElement.classList.toggle("dark", t === "dark");
    document.documentElement.style.colorScheme = t;
  }, theme);
  await page.waitForTimeout(150);
}

async function main() {
  const outDir = path.join(process.cwd(), "docs", "screenshots");
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium
    .launch({ channel: "chrome", headless: true })
    .catch(() => chromium.launch({ headless: true }));

  const consoleErrors: string[] = [];
  let totalShots = 0;

  for (const vp of VIEWPORTS) {
    for (const theme of THEMES) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      page.setDefaultNavigationTimeout(30000);

      page.on("pageerror", (err) => {
        consoleErrors.push(`[${vp.name}-${theme}] pageerror: ${err.message}`);
      });
      page.on("console", (msg) => {
        if (msg.type() === "error") {
          consoleErrors.push(`[${vp.name}-${theme}] console.error: ${msg.text()}`);
        }
      });

      const snap = async (name: string, fullPage = false) => {
        const file = path.join(outDir, `${name}-${vp.name}-${theme}.png`);
        await page.screenshot({ path: file, fullPage });
        totalShots += 1;
      };

      // a. Dashboard penuh
      await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector(".admin-root", { timeout: 15000 });
      await setTheme(page, theme);
      await page.waitForTimeout(350);
      await snap("dashboard", true);

      // e. Chart states: awal, zoom, pan, tooltip, drag proyeksi
      const chartSection = page.locator('section[aria-labelledby="chart-panel-title"]');
      if (await chartSection.count()) {
        await chartSection.scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await chartSection.screenshot({
          path: path.join(outDir, `chart-awal-${vp.name}-${theme}.png`),
        });
        totalShots += 1;

        // Zoom in
        const zoomInBtn = page.locator('button[aria-label="Zoom in grafik"]');
        if (await zoomInBtn.count()) {
          await zoomInBtn.click();
          await page.waitForTimeout(200);
          await chartSection.screenshot({
            path: path.join(outDir, `chart-zoom-${vp.name}-${theme}.png`),
          });
          totalShots += 1;
        }

        // Pan chart via mouse drag on SVG
        const svg = chartSection.locator("svg[role='img']").first();
        const box = await svg.boundingBox();
        if (box) {
          await page.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.5);
          await page.mouse.down();
          await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.5, {
            steps: 8,
          });
          await page.mouse.up();
          await page.waitForTimeout(250);
          await chartSection.screenshot({
            path: path.join(outDir, `chart-pan-${vp.name}-${theme}.png`),
          });
          totalShots += 1;

          // Hover for tooltip
          await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.45);
          await page.waitForTimeout(200);
          await chartSection.screenshot({
            path: path.join(outDir, `chart-tooltip-${vp.name}-${theme}.png`),
          });
          totalShots += 1;
        }

        // Reset zoom & drag projection point if present
        const resetBtn = page.locator('button[aria-label="Reset zoom grafik"]');
        if (await resetBtn.count()) {
          await resetBtn.click();
          await page.waitForTimeout(200);
        }
        const projHandle = chartSection.locator('[data-projection-handle="true"]').first();
        if (await projHandle.count()) {
          const pBox = await projHandle.boundingBox();
          if (pBox) {
            await page.mouse.move(pBox.x + pBox.width / 2, pBox.y + pBox.height / 2);
            await page.mouse.down();
            await page.mouse.move(pBox.x + pBox.width / 2, pBox.y - 36, { steps: 6 });
            await page.mouse.up();
            await page.waitForTimeout(200);
          }
        }
        await chartSection.screenshot({
          path: path.join(outDir, `chart-drag-${vp.name}-${theme}.png`),
        });
        totalShots += 1;
      }

      // Scroll back to top for topbar interactions
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(150);

      // c. Popover profil terbuka
      const profileBtn = page.locator('button[aria-label^="Menu profil"]');
      if (await profileBtn.count()) {
        await profileBtn.click();
        await page.waitForTimeout(220);
        await snap("popover-profil");

        // d. Modal Profil Saya, tiga tab
        const profilSayaBtn = page.getByRole("menuitem", { name: /Profil Saya/i });
        if (await profilSayaBtn.count()) {
          await profilSayaBtn.click();
          await page.waitForTimeout(250);
          await snap("profil-tab-profil");

          const tabKeamanan = page.getByRole("tab", { name: /Keamanan/i });
          if (await tabKeamanan.count()) {
            await tabKeamanan.click();
            await page.waitForTimeout(180);
            await snap("profil-tab-keamanan");
          }

          const tabPrefs = page.getByRole("tab", { name: /Preferensi/i });
          if (await tabPrefs.count()) {
            await tabPrefs.click();
            await page.waitForTimeout(180);
            await snap("profil-tab-preferensi");
          }

          await page.keyboard.press("Escape");
          await page.waitForTimeout(180);
        }
      }

      // f1. Notification Center
      const notifBtn = page.locator('button[aria-label^="Notifikasi"]');
      if (await notifBtn.count()) {
        await notifBtn.click();
        await page.waitForTimeout(220);
        await snap("popover-notif");
        await page.keyboard.press("Escape");
        await page.waitForTimeout(150);
      }

      // f2. Drawer Log Aktivitas
      const auditBtn = page.locator('button[aria-label="Log Aktivitas Admin"]');
      if (await auditBtn.count()) {
        await auditBtn.click();
        await page.waitForTimeout(250);
        await snap("drawer-audit");
        await page.keyboard.press("Escape");
        await page.waitForTimeout(150);
      }

      // f3. Modal shortcut '?'
      await page.keyboard.press("Shift+?");
      await page.waitForTimeout(220);
      await snap("modal-shortcuts");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(150);

      // b. Modal Tambah Bahan (open + scrolled)
      const menuBtn = page.locator('button[aria-label="Buka menu navigasi"]');
      if (vp.width < 1024 && (await menuBtn.isVisible())) {
        await menuBtn.click();
        await page.waitForTimeout(200);
      }
      const bahanNav = page.getByRole("button", { name: /Database Bahan/i });
      if (await bahanNav.count()) {
        await bahanNav.first().click();
        await page.waitForTimeout(250);
        const addBtn = page.getByRole("button", { name: /Tambah Bahan/i });
        if (await addBtn.count()) {
          await addBtn.first().click();
          await page.waitForTimeout(250);
          await snap("modal-bahan-top");

          // Scroll modal body down
          await page.evaluate(() => {
            const scrollEl = document.querySelector('[role="dialog"] .admin-thin-scroll');
            if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;
          });
          await page.waitForTimeout(200);
          await snap("modal-bahan-scrolled");

          await page.keyboard.press("Escape");
          await page.waitForTimeout(150);
        }
      }

      // g. Tahap 2: Moderasi & Tambah Resep Baru
      await page.goto(`${BASE_URL}/admin/resep/moderasi`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("main h1", { timeout: 15000 });
      await setTheme(page, theme);
      await page.waitForTimeout(250);
      await snap("tahap2-moderasi", true);

      await page.goto(`${BASE_URL}/admin/resep/baru`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("main h1", { timeout: 15000 });
      await setTheme(page, theme);
      await page.waitForTimeout(250);
      await snap("tahap2-resep-baru", true);

      await context.close();
    }
  }

  await browser.close();

  console.log(`Captured ${totalShots} screenshots to ${outDir}`);
  if (consoleErrors.length > 0) {
    console.log(`\nConsole/Page errors (${consoleErrors.length}):`);
    consoleErrors.slice(0, 20).forEach((e) => console.log(" -", e));
  } else {
    console.log("0 console/page errors during visual verification.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
