import { chromium, type Page } from "playwright";
import * as fs from "node:fs";
import * as path from "node:path";

const BASE_URL = process.env.ADMIN_URL ?? "http://localhost:3001";

const VIEWPORTS = [
  { name: "360x800", width: 360, height: 800 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1440x900", width: 1440, height: 900 },
];

const THEMES = ["light", "dark"] as const;

const ROUTES = [
  { name: "dashboard", path: "/dashboard/admin", waitFor: '[aria-labelledby="chart-panel-title"]' },
  { name: "pengguna", path: "/dashboard/admin/pengguna", waitFor: "main h1" },
  { name: "bahan", path: "/dashboard/admin/bahan", waitFor: "main h1" },
  { name: "moderasi", path: "/dashboard/admin/resep", waitFor: '[role="tablist"], main h1' },
  { name: "resep-baru", path: "/dashboard/admin/resep/baru", waitFor: "main h1" },
  { name: "edukasi", path: "/dashboard/admin/konten-edukasi", waitFor: "main h1" },
  {
    name: "peta-kuliner",
    path: "/dashboard/admin/peta-kuliner",
    waitFor: '.maplibregl-ctrl-zoom-in, button[aria-label*="Zoom"], main h1',
  },
  { name: "settings", path: "/dashboard/admin/settings", waitFor: "main h1" },
];

const SIDEBAR_MENUS = [
  "Dasbor",
  "Pengguna",
  "Database Bahan",
  "Moderasi Resep",
  "Tambah Resep",
  "Konten Edukasi",
  "Peta Kuliner",
  "Peran & Akses",
  "Pengaturan",
];

type RuleKind =
  | "panel-overflow"
  | "scroll-x"
  | "text-clip-wrap"
  | "black-border"
  | "touch-target"
  | "dark-contrast"
  | "transparent-surface";

interface Violation {
  route: string;
  viewport: string;
  theme: string;
  state: string;
  rule: RuleKind;
  selector: string;
  detail: string;
  elemRect: string;
  parentRect: string;
}

async function setTheme(page: Page, theme: "light" | "dark") {
  await page.evaluate((t) => {
    window.localStorage.setItem("food-rescue-admin-theme-v2", t);
    window.localStorage.setItem("sirkula-admin-theme", t);
    document.documentElement.classList.toggle("dark", t === "dark");
    document.documentElement.style.colorScheme = t;
    document.getAnimations().forEach((a) => {
      try {
        a.finish();
      } catch {
        // ignore non-finite animations
      }
    });
  }, theme);
  await page.waitForTimeout(300);
}

async function runDomAudit(
  page: Page,
  route: string,
  viewport: string,
  vpWidth: number,
  theme: "light" | "dark",
  state: string
): Promise<Violation[]> {
  const raw = await page.evaluate(
    ({ vpW, curTheme }) => {
      const TOL = 0.5;
      const issues: Array<{
        rule:
          | "panel-overflow"
          | "scroll-x"
          | "text-clip-wrap"
          | "black-border"
          | "touch-target"
          | "dark-contrast"
          | "transparent-surface";
        selector: string;
        detail: string;
        elemRect: string;
        parentRect: string;
      }> = [];

      const getSelector = (el: Element): string => {
        if (el.id) return `#${el.id}`;
        const tag = el.tagName.toLowerCase();
        const cls =
          typeof el.className === "string"
            ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3).join(".")
            : "";
        const aria = el.getAttribute("aria-label");
        return `${tag}${cls ? `.${cls}` : ""}${aria ? `[aria-label="${aria.slice(0, 24)}"]` : ""}`;
      };

      const fmtRect = (r: DOMRect) =>
        `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`;

      const isVisible = (el: Element): boolean => {
        const style = window.getComputedStyle(el);
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          parseFloat(style.opacity) === 0
        ) {
          return false;
        }
        if (el.classList.contains("sr-only")) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0.5 && r.height > 0.5;
      };

      const parseRgba = (str: string): [number, number, number, number] | null => {
        const m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
        if (!m) return null;
        return [
          parseFloat(m[1]),
          parseFloat(m[2]),
          parseFloat(m[3]),
          m[4] !== undefined ? parseFloat(m[4]) : 1,
        ];
      };

      const relLum = (r: number, g: number, b: number) => {
        const lin = [r, g, b].map((v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
      };

      const contrastRatio = (c1: [number, number, number], c2: [number, number, number]) => {
        const l1 = relLum(c1[0], c1[1], c1[2]);
        const l2 = relLum(c2[0], c2[1], c2[2]);
        const lighter = Math.max(l1, l2);
        const darker = Math.min(l1, l2);
        return (lighter + 0.05) / (darker + 0.05);
      };

      const resolveBgRgb = (el: Element): [number, number, number] => {
        const layers: Array<[number, number, number, number]> = [];
        let cur: Element | null = el;
        while (cur) {
          const bg = parseRgba(window.getComputedStyle(cur).backgroundColor);
          if (bg && bg[3] > 0.01) {
            layers.unshift(bg);
            if (bg[3] >= 0.99) break;
          }
          cur = cur.parentElement;
        }
        let r = curTheme === "dark" ? 13 : 246;
        let g = curTheme === "dark" ? 20 : 248;
        let b = curTheme === "dark" ? 16 : 247;
        for (const [lr, lg, lb, la] of layers) {
          r = Math.round(lr * la + r * (1 - la));
          g = Math.round(lg * la + g * (1 - la));
          b = Math.round(lb * la + b * (1 - la));
        }
        return [r, g, b];
      };

      // 1. Document horizontal overflow
      if (document.documentElement.scrollWidth > window.innerWidth + 1) {
        issues.push({
          rule: "scroll-x",
          selector: "html",
          detail: `documentElement.scrollWidth (${document.documentElement.scrollWidth}) > innerWidth (${window.innerWidth})`,
          elemRect: `${document.documentElement.scrollWidth}x${document.documentElement.scrollHeight}`,
          parentRect: `${window.innerWidth}x${window.innerHeight}`,
        });
      }

      // 2. Check modal/popover surface transparency (alpha >= 0.95)
      document.querySelectorAll('[role="dialog"] .glass-modal-surface, [role="menu"]').forEach((surf) => {
        if (!isVisible(surf)) return;
        const bg = parseRgba(window.getComputedStyle(surf).backgroundColor);
        if (!bg || bg[3] < 0.95) {
          const r = surf.getBoundingClientRect();
          issues.push({
            rule: "transparent-surface",
            selector: getSelector(surf),
            detail: `Surface alpha (${bg ? bg[3].toFixed(2) : "0"}) < 0.95`,
            elemRect: fmtRect(r),
            parentRect: `${window.innerWidth}x${window.innerHeight}`,
          });
        }
      });

      // 3. Check panels for child overflow
      const panels = document.querySelectorAll('[role="dialog"], [role="menu"], .admin-card');
      panels.forEach((panel) => {
        if (!isVisible(panel)) return;
        const pRect = panel.getBoundingClientRect();
        const pStyle = window.getComputedStyle(panel);
        const isScrollablePanel = pStyle.overflowX === "auto" || pStyle.overflowX === "scroll";

        if (!isScrollablePanel && pRect.right > window.innerWidth + TOL) {
          issues.push({
            rule: "panel-overflow",
            selector: getSelector(panel),
            detail: `Panel right (${pRect.right.toFixed(1)}) > viewport (${window.innerWidth})`,
            elemRect: fmtRect(pRect),
            parentRect: `0,0 ${window.innerWidth}x${window.innerHeight}`,
          });
        }
        if (!isScrollablePanel && pRect.left < -TOL) {
          issues.push({
            rule: "panel-overflow",
            selector: getSelector(panel),
            detail: `Panel left (${pRect.left.toFixed(1)}) < 0`,
            elemRect: fmtRect(pRect),
            parentRect: `0,0 ${window.innerWidth}x${window.innerHeight}`,
          });
        }

        panel.querySelectorAll("*").forEach((child) => {
          if (!isVisible(child)) return;
          const cStyle = window.getComputedStyle(child);
          if (cStyle.position === "fixed") return;
          let p: Element | null = child.parentElement;
          let insideHorizontalScroll = false;
          let insideClippedSvg = false;
          while (p && p !== panel) {
            const ps = window.getComputedStyle(p);
            if (ps.overflowX === "auto" || ps.overflowX === "scroll") {
              insideHorizontalScroll = true;
              break;
            }
            if (p.tagName.toLowerCase() === "svg") {
              insideClippedSvg = true;
              break;
            }
            p = p.parentElement;
          }
          if (insideHorizontalScroll || insideClippedSvg) return;

          const cRect = child.getBoundingClientRect();
          if (cRect.left < pRect.left - TOL || cRect.right > pRect.right + TOL) {
            let clippedByParent = false;
            let cp: Element | null = child.parentElement;
            while (cp && cp !== panel) {
              const cps = window.getComputedStyle(cp);
              if (cps.overflow === "hidden" || cps.overflowX === "hidden") {
                clippedByParent = true;
                break;
              }
              cp = cp.parentElement;
            }
            if (!clippedByParent) {
              issues.push({
                rule: "panel-overflow",
                selector: getSelector(child),
                detail: `Child X (${cRect.left.toFixed(1)}..${cRect.right.toFixed(1)}) exceeds panel (${pRect.left.toFixed(1)}..${pRect.right.toFixed(1)})`,
                elemRect: fmtRect(cRect),
                parentRect: fmtRect(pRect),
              });
            }
          }
        });
      });

      // 4. All visible elements: scroll-x, black borders, text clip, touch target, dark contrast
      document.querySelectorAll("body *").forEach((el) => {
        if (!isVisible(el)) return;
        const st = window.getComputedStyle(el);
        const tagLower = el.tagName.toLowerCase();

        const isIntentionalScroll =
          st.overflowX === "auto" ||
          st.overflowX === "scroll" ||
          st.textOverflow === "ellipsis" ||
          tagLower === "input" ||
          tagLower === "textarea" ||
          tagLower === "svg" ||
          el.closest("svg") !== null;

        if (
          !isIntentionalScroll &&
          el.clientWidth > 0 &&
          el.scrollWidth > el.clientWidth + 2 &&
          st.overflowX !== "hidden"
        ) {
          const r = el.getBoundingClientRect();
          const pr = el.parentElement?.getBoundingClientRect();
          issues.push({
            rule: "scroll-x",
            selector: getSelector(el),
            detail: `scrollWidth (${el.scrollWidth}) > clientWidth (${el.clientWidth})`,
            elemRect: fmtRect(r),
            parentRect: pr ? fmtRect(pr) : "-",
          });
        }

        // Black border / outline check
        const checkBlack = (color: string, width: string, style: string, kind: string) => {
          if (
            style !== "none" &&
            parseFloat(width) > 0 &&
            (color === "rgb(0, 0, 0)" || color === "rgba(0, 0, 0, 1)")
          ) {
            const r = el.getBoundingClientRect();
            const pr = el.parentElement?.getBoundingClientRect();
            issues.push({
              rule: "black-border",
              selector: getSelector(el),
              detail: `${kind} is pure black (${color}, ${width})`,
              elemRect: fmtRect(r),
              parentRect: pr ? fmtRect(pr) : "-",
            });
          }
        };
        checkBlack(st.borderTopColor, st.borderTopWidth, st.borderTopStyle, "border-top");
        checkBlack(st.borderRightColor, st.borderRightWidth, st.borderRightStyle, "border-right");
        checkBlack(st.borderBottomColor, st.borderBottomWidth, st.borderBottomStyle, "border-bottom");
        checkBlack(st.borderLeftColor, st.borderLeftWidth, st.borderLeftStyle, "border-left");
        checkBlack(st.outlineColor, st.outlineWidth, st.outlineStyle, "outline");

        // Truncated text without ellipsis on nowrap elements
        if (
          st.whiteSpace === "nowrap" &&
          st.textOverflow !== "ellipsis" &&
          el.clientWidth > 0 &&
          el.scrollWidth > el.clientWidth + 2 &&
          st.overflowX === "hidden"
        ) {
          const r = el.getBoundingClientRect();
          const pr = el.parentElement?.getBoundingClientRect();
          issues.push({
            rule: "text-clip-wrap",
            selector: getSelector(el),
            detail: `Text clipped without ellipsis (${el.scrollWidth} > ${el.clientWidth})`,
            elemRect: fmtRect(r),
            parentRect: pr ? fmtRect(pr) : "-",
          });
        }

        // Touch target < 44px on viewport <= 768
        if (
          vpW <= 768 &&
          el.matches(
            'button, a, select, input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), [role="tab"], [role="menuitem"]'
          ) &&
          !el.closest(".maplibregl-ctrl-group") &&
          !el.closest(".maplibregl-ctrl-attrib")
        ) {
          const r = el.getBoundingClientRect();
          if (r.width < 43.5 || r.height < 43.5) {
            const pr = el.parentElement?.getBoundingClientRect();
            issues.push({
              rule: "touch-target",
              selector: getSelector(el),
              detail: `Touch target ${Math.round(r.width)}x${Math.round(r.height)} < 44x44px`,
              elemRect: fmtRect(r),
              parentRect: pr ? fmtRect(pr) : "-",
            });
          }
        }

        // Dark mode WCAG AA contrast check
        if (
          curTheme === "dark" &&
          el.matches("p, span, h1, h2, h3, h4, label, a, button, th, td") &&
          el.children.length === 0 &&
          (el.textContent?.trim().length ?? 0) > 0
        ) {
          const fg = parseRgba(st.color);
          if (fg && fg[3] >= 0.8) {
            const bg = resolveBgRgb(el);
            const ratio = contrastRatio([fg[0], fg[1], fg[2]], bg);
            const fontSize = parseFloat(st.fontSize);
            const fontWeight = parseInt(st.fontWeight, 10) || 400;
            const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
            const minRatio = isLarge ? 3.0 : 4.5;
            if (ratio < minRatio) {
              const r = el.getBoundingClientRect();
              const pr = el.parentElement?.getBoundingClientRect();
              issues.push({
                rule: "dark-contrast",
                selector: getSelector(el),
                detail: `Contrast ${ratio.toFixed(2)}:1 < ${minRatio}:1 ("${(el.textContent ?? "").trim().slice(0, 20)}")`,
                elemRect: fmtRect(r),
                parentRect: pr ? fmtRect(pr) : "-",
              });
            }
          }
        }
      });

      return issues;
    },
    { vpW: vpWidth, curTheme: theme }
  );

  const seen = new Set<string>();
  const out: Violation[] = [];
  for (const item of raw) {
    const key = `${item.rule}|${item.selector}|${item.detail}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ route, viewport, theme, state, ...item });
  }
  return out;
}

async function main() {
  const browser = await chromium
    .launch({ channel: "chrome", headless: true })
    .catch(() => chromium.launch({ headless: true }));

  const allViolations: Violation[] = [];
  const summaryRows: Array<{
    viewport: string;
    theme: string;
    violations: number;
  }> = [];

  for (const vp of VIEWPORTS) {
    for (const theme of THEMES) {
      console.log(`Auditing ${vp.name} (${theme})...`);
      let vpThemeCount = 0;
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
      });
      await context.addInitScript(
        `window.__name = (fn) => fn;
         window.localStorage.setItem("food-rescue-admin-theme-v2", "${theme}");
         window.localStorage.setItem("sirkula-admin-theme", "${theme}");`
      );
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      page.setDefaultNavigationTimeout(30000);

      // 1. Audit all 5 routes using key selector waits
      for (const route of ROUTES) {
        await page.goto(`${BASE_URL}${route.path}`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector(route.waitFor, { timeout: 15000 });
        await setTheme(page, theme);
        const v = await runDomAudit(page, route.name, vp.name, vp.width, theme, "default");
        vpThemeCount += v.length;
        allViolations.push(...v);
      }

      // 2. Audit all sidebar menus on /
      await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector('[aria-labelledby="chart-panel-title"]', { timeout: 15000 });
      await setTheme(page, theme);

      for (const menuLabel of SIDEBAR_MENUS) {
        const menuBtn = page.locator('button[aria-label="Buka menu navigasi"]');
        if (vp.width < 1024 && (await menuBtn.isVisible())) {
          await menuBtn.click();
          await page.waitForTimeout(220);
        }
        const navScope =
          vp.width < 1024
            ? page.locator('[role="dialog"] nav[aria-label="Navigasi utama admin"]')
            : page.locator('nav[aria-label="Navigasi utama admin"]');
        const navBtn = navScope.getByRole("button", { name: new RegExp(menuLabel, "i") });
        if (await navBtn.count()) {
          await navBtn.first().click();
          await page.waitForSelector("main h1, main h2", { timeout: 10000 });
          await page.waitForTimeout(260);
          const vMenu = await runDomAudit(
            page,
            `sidebar:${menuLabel}`,
            vp.name,
            vp.width,
            theme,
            "default"
          );
          vpThemeCount += vMenu.length;
          allViolations.push(...vMenu);
        }
      }

      // 3. Audit open UI states on Dashboard
      await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector('[aria-labelledby="chart-panel-title"]', { timeout: 15000 });
      await setTheme(page, theme);

      // Profile popover + Profil Saya modal
      const profileBtn = page.locator('button[aria-label^="Menu profil"]');
      if (await profileBtn.count()) {
        await profileBtn.click();
        await page.locator('[role="menu"]:visible').first().waitFor({ timeout: 5000 });
        await page.waitForTimeout(220);
        const v = await runDomAudit(page, "dashboard", vp.name, vp.width, theme, "popover-profil");
        vpThemeCount += v.length;
        allViolations.push(...v);

        const profilSayaBtn = page
          .locator('[role="menu"]:visible')
          .getByRole("menuitem", { name: /Profil Saya/i });
        if (await profilSayaBtn.count()) {
          await profilSayaBtn.first().click();
          await page.waitForSelector('[role="dialog"]', { timeout: 5000 });
          const vModal = await runDomAudit(page, "dashboard", vp.name, vp.width, theme, "modal-profil");
          vpThemeCount += vModal.length;
          allViolations.push(...vModal);
          await page.keyboard.press("Escape");
          await page.waitForTimeout(220);
        }
      }

      // Notification center
      const notifBtn = page.locator('button[aria-label^="Notifikasi"]');
      if (await notifBtn.count()) {
        await notifBtn.click();
        await page.locator('[role="dialog"]:visible, [role="menu"]:visible').first().waitFor({ timeout: 5000 });
        await page.waitForTimeout(200);
        const v = await runDomAudit(page, "dashboard", vp.name, vp.width, theme, "popover-notif");
        vpThemeCount += v.length;
        allViolations.push(...v);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(220);
      }

      // Audit Log Drawer
      const auditBtn = page.locator('button[aria-label="Log Aktivitas Admin"]');
      if (await auditBtn.count()) {
        await auditBtn.click();
        await page.waitForSelector('[role="dialog"]', { timeout: 5000 });
        await page.waitForTimeout(450);
        const v = await runDomAudit(page, "dashboard", vp.name, vp.width, theme, "drawer-audit");
        vpThemeCount += v.length;
        allViolations.push(...v);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(220);
      }

      // Shortcuts modal '?'
      await page.keyboard.press("Shift+?");
      await page.waitForSelector('[role="dialog"]', { timeout: 5000 });
      const vShort = await runDomAudit(page, "dashboard", vp.name, vp.width, theme, "modal-shortcuts");
      vpThemeCount += vShort.length;
      allViolations.push(...vShort);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(220);

      // Modal Tambah Bahan
      const menuBtn2 = page.locator('button[aria-label="Buka menu navigasi"]');
      if (vp.width < 1024 && (await menuBtn2.isVisible())) {
        await menuBtn2.click();
        await page.waitForTimeout(220);
      }
      const bahanScope =
        vp.width < 1024
          ? page.locator('[role="dialog"] nav[aria-label="Navigasi utama admin"]')
          : page.locator('nav[aria-label="Navigasi utama admin"]');
      const bahanNav = bahanScope.getByRole("button", { name: /Database Bahan/i });
      if (await bahanNav.count()) {
        await bahanNav.first().click();
        await page.waitForSelector('button:has-text("Tambah Bahan")', { timeout: 10000 });
        await page.getByRole("button", { name: /Tambah Bahan/i }).first().click();
        await page.waitForSelector('[role="dialog"]', { timeout: 5000 });
        const vModal = await runDomAudit(page, "database-bahan", vp.name, vp.width, theme, "modal-tambah-bahan");
        vpThemeCount += vModal.length;
        allViolations.push(...vModal);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(200);
      }

      summaryRows.push({ viewport: vp.name, theme, violations: vpThemeCount });
      await context.close();
    }
  }

  await browser.close();

  const outDir = path.join(process.cwd(), "docs");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const reportJsonPath = path.join(outDir, "overflow-audit-report.json");
  fs.writeFileSync(
    reportJsonPath,
    JSON.stringify({ summary: summaryRows, violations: allViolations }, null, 2),
    "utf-8"
  );

  console.log("\n=== SUMMARY PER VIEWPORT & THEME ===");
  console.table(summaryRows);

  if (allViolations.length > 0) {
    console.log(`\n=== VIOLATIONS (${allViolations.length}) ===`);
    console.table(
      allViolations.slice(0, 60).map((v) => ({
        route: v.route,
        vp: v.viewport,
        theme: v.theme,
        state: v.state,
        rule: v.rule,
        selector: v.selector.slice(0, 36),
        detail: v.detail.slice(0, 50),
      }))
    );
    process.exit(1);
  } else {
    console.log("\nZERO VIOLATIONS across all viewports, themes, routes, menus, and states!");
    process.exit(0);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
