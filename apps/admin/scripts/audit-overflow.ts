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

const ROUTES = [
  { name: "dashboard", path: "/" },
  { name: "moderasi", path: "/admin/resep/moderasi" },
  { name: "resep-baru", path: "/admin/resep/baru" },
  { name: "edukasi", path: "/admin/konten-edukasi" },
  { name: "peta-kuliner", path: "/admin/peta-kuliner" },
];

interface Violation {
  route: string;
  viewport: string;
  theme: string;
  state: string;
  rule: "panel-overflow" | "scroll-x" | "text-clip-wrap" | "black-border";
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
  }, theme);
  await page.waitForTimeout(150);
}

async function runDomAudit(
  page: Page,
  route: string,
  viewport: string,
  theme: string,
  state: string
): Promise<Violation[]> {
  const raw = await page.evaluate(() => {
    const TOL = 0.5;
    const issues: Array<{
      rule: "panel-overflow" | "scroll-x" | "text-clip-wrap" | "black-border";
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
          ? el.className
              .trim()
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 3)
              .join(".")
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

    // 2. Check panels (modals, drawers, popovers, cards) for child overflow
    const panels = document.querySelectorAll(
      '[role="dialog"], [role="menu"], .admin-card'
    );
    panels.forEach((panel) => {
      if (!isVisible(panel)) return;
      const pRect = panel.getBoundingClientRect();
      const pStyle = window.getComputedStyle(panel);
      const isScrollablePanel =
        pStyle.overflowX === "auto" || pStyle.overflowX === "scroll";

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

      const descendants = panel.querySelectorAll("*");
      descendants.forEach((child) => {
        if (!isVisible(child)) return;
        const cStyle = window.getComputedStyle(child);
        if (cStyle.position === "fixed") return;
        // Skip elements inside an intentional horizontal scroll container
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
        if (
          cRect.left < pRect.left - TOL ||
          cRect.right > pRect.right + TOL
        ) {
          // Ignore elements inside a parent with overflow-hidden if parent itself is within panel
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

    // 3. Check all visible elements for unintentional scrollWidth > clientWidth & black borders & wrapped badges/buttons
    const allEls = document.querySelectorAll("body *");
    allEls.forEach((el) => {
      if (!isVisible(el)) return;
      const st = window.getComputedStyle(el);

      // Unintentional horizontal overflow on non-scroll elements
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
    });

    return issues;
  });

  // Deduplicate similar issues within the same state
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
  const browser = await chromium.launch({ channel: "chrome", headless: true }).catch(() =>
    chromium.launch({ headless: true })
  );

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
      await context.addInitScript("window.__name = (fn) => fn;");
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      page.setDefaultNavigationTimeout(30000);

      // 1. Audit all 5 routes in default state
      for (const route of ROUTES) {
        await page.goto(`${BASE_URL}${route.path}`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector(".admin-root", { timeout: 15000 });
        await page.waitForTimeout(400);
        await setTheme(page, theme);
        const v = await runDomAudit(page, route.name, vp.name, theme, "default");
        vpThemeCount += v.length;
        allViolations.push(...v);
      }

      // 2. Audit open UI states on Dashboard
      await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector(".admin-root", { timeout: 15000 });
      await page.waitForTimeout(300);
      await setTheme(page, theme);

      // Profile popover
      const profileBtn = page.locator('button[aria-label^="Menu profil"]');
      if (await profileBtn.count()) {
        await profileBtn.click();
        await page.waitForTimeout(200);
        const v = await runDomAudit(page, "dashboard", vp.name, theme, "popover-profil");
        vpThemeCount += v.length;
        allViolations.push(...v);

        // Open Profil Saya modal from popover
        const profilSayaBtn = page.getByRole("menuitem", { name: /Profil Saya/i });
        if (await profilSayaBtn.count()) {
          await profilSayaBtn.click();
          await page.waitForTimeout(250);
          const vModal = await runDomAudit(page, "dashboard", vp.name, theme, "modal-profil");
          vpThemeCount += vModal.length;
          allViolations.push(...vModal);
          await page.keyboard.press("Escape");
          await page.waitForTimeout(150);
        }
      }

      // Notification center
      const notifBtn = page.locator('button[aria-label^="Notifikasi"]');
      if (await notifBtn.count()) {
        await notifBtn.click();
        await page.waitForTimeout(200);
        const v = await runDomAudit(page, "dashboard", vp.name, theme, "popover-notif");
        vpThemeCount += v.length;
        allViolations.push(...v);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(150);
      }

      // Audit Log Drawer
      const auditBtn = page.locator('button[aria-label="Log Aktivitas Admin"]');
      if (await auditBtn.count()) {
        await auditBtn.click();
        await page.waitForTimeout(450);
        const v = await runDomAudit(page, "dashboard", vp.name, theme, "drawer-audit");
        vpThemeCount += v.length;
        allViolations.push(...v);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(150);
      }

      // Shortcuts modal '?'
      await page.keyboard.press("Shift+?");
      await page.waitForTimeout(200);
      if (await page.locator('[role="dialog"]').count()) {
        const v = await runDomAudit(page, "dashboard", vp.name, theme, "modal-shortcuts");
        vpThemeCount += v.length;
        allViolations.push(...v);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(150);
      }

      // Database Bahan + Modal Tambah Bahan
      const menuBtn = page.locator('button[aria-label="Buka menu navigasi"]');
      if (vp.width < 1024 && (await menuBtn.isVisible())) {
        await menuBtn.click();
        await page.waitForTimeout(200);
      }
      const bahanNav = page.getByRole("button", { name: /Database Bahan/i });
      if (await bahanNav.count()) {
        await bahanNav.first().click();
        await page.waitForTimeout(250);
        const vPage = await runDomAudit(page, "database-bahan", vp.name, theme, "default");
        vpThemeCount += vPage.length;
        allViolations.push(...vPage);

        const addBtn = page.getByRole("button", { name: /Tambah Bahan/i });
        if (await addBtn.count()) {
          await addBtn.first().click();
          await page.waitForTimeout(250);
          const vModal = await runDomAudit(page, "database-bahan", vp.name, theme, "modal-tambah-bahan");
          vpThemeCount += vModal.length;
          allViolations.push(...vModal);
          await page.keyboard.press("Escape");
          await page.waitForTimeout(150);
        }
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
        selector: v.selector.slice(0, 40),
        detail: v.detail.slice(0, 55),
      }))
    );
    process.exit(1);
  } else {
    console.log("\nZERO VIOLATIONS across all viewports, themes, routes, and states!");
    process.exit(0);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
