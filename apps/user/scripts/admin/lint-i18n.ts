import * as fs from "node:fs";
import * as path from "node:path";

const ROOTS = ["app/dashboard/admin", "components/admin"];
const EXTENSIONS = new Set([".tsx", ".jsx"]);

// Kata-kata Inggris antarmuka umum yang tidak boleh muncul langsung di JSX/atribut UI
const FORBIDDEN_ENGLISH_UI = [
  /\bDashboard\b/,
  /\bOverview\b/,
  /\bSettings\b/,
  /\bDepartment\b/,
  /\bTotal Booking\b/i,
  /\bActive\b/,
  /\bInactive\b/,
  /\bSign Out\b/i,
  /\bSign In\b/i,
  /\bLog Out\b/i,
  /\bAdd User\b/i,
  /\bSubmit\b/,
  /\bCancel\b/,
  /\bDelete\b/,
  /\bUpload\b/,
  /\bDownload\b/,
  /\bLoading\b/,
  /\bRetry\b/,
  /\bSearch\b/,
  /\bPlease\b/,
  /\bPrevious\b/,
  /\bNext\b/,
  /\bApprove\b/,
  /\bReject\b/,
  /\bExport\b/,
  /\bSave Changes\b/i,
  /\bSave Draft\b/i,
  /\bDraft\b/,
  /\bInitiative Tracker\b/i,
  /\bAdmin Panel\b/,
];

interface Hit {
  file: string;
  line: number;
  word: string;
  snippet: string;
}

function walk(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out);
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

function scanFile(filePath: string): Hit[] {
  const rel = path.relative(process.cwd(), filePath).replace(/\\/g, "/");
  const lines = fs.readFileSync(filePath, "utf-8").split(/\r?\n/);
  const hits: Hit[] = [];

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (
      !trimmed ||
      trimmed.startsWith("import ") ||
      trimmed.startsWith("//") ||
      trimmed.startsWith("/*") ||
      trimmed.startsWith("*")
    ) {
      return;
    }

    // Periksa teks antar tag JSX (>...<) dan atribut UI berpetik
    const uiFragments: string[] = [];
    const tagTextMatches = trimmed.matchAll(/>([^<>{}]+)</g);
    for (const m of tagTextMatches) {
      if (m[1]?.trim()) uiFragments.push(m[1].trim());
    }

    const attrMatches = trimmed.matchAll(
      /\b(?:placeholder|aria-label|title|label|description|alt|confirmLabel|cancelLabel|actionLabel|subtitle|sdgBadge|breadcrumb)=["']([^"']+)["']/g
    );
    for (const m of attrMatches) {
      if (m[1]?.trim()) uiFragments.push(m[1].trim());
    }

    for (const frag of uiFragments) {
      for (const rx of FORBIDDEN_ENGLISH_UI) {
        if (rx.test(frag)) {
          hits.push({
            file: rel,
            line: idx + 1,
            word: rx.source,
            snippet: frag.slice(0, 70),
          });
        }
      }
    }
  });

  return hits;
}

function main() {
  const files = ROOTS.flatMap((r) => walk(path.join(process.cwd(), r)));
  const allHits = files.flatMap(scanFile);

  if (allHits.length > 0) {
    console.error(`\n[lint:i18n] Ditemukan ${allHits.length} string non-Indonesia di JSX/atribut UI:\n`);
    console.table(allHits.slice(0, 50));
    process.exit(1);
  } else {
    console.log(`[lint:i18n] Lolos: 0 string non-Indonesia di ${files.length} file JSX.`);
    process.exit(0);
  }
}

main();
