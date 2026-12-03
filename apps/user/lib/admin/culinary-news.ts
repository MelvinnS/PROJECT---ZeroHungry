/**
 * Berita Kuliner & Pangan Nusantara (Client-direct, tanpa proxy/backend)
 * Sumber teruji langsung dari peramban (HTTP 200 + CORS aktif via api.rss2json.com):
 * 1. Detik Food RSS (https://food.detik.com/rss) — 100% kuliner + foto asli
 * 2. Google News RSS Kuliner Indonesia — 100% kuliner lintas media nasional
 * 3. ANTARA News Lifestyle — disaring ketat dengan skor positif/negatif kuliner
 * Cache terpisah per scope ("nasional" dan per provinsi) dengan TTL 5 menit.
 * Catatan produksi: lihat apps/admin/docs/BACKEND-DITUNDA.md (agregator server).
 */

import {
  getCuratedRegionalDigests,
  matchesProvinceAliases,
} from "@/lib/admin/data/province-aliases";

export type CulinaryTopicLabel = "Kuliner" | "Pangan" | "Limbah Pangan";

export interface CulinaryNewsItem {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string; // ISO
  snippet: string;
  imageUrl?: string;
  topicLabel: CulinaryTopicLabel;
  isCuratedFallback?: boolean;
}

export interface NewsCachePayload {
  fetchedAt: number;
  items: CulinaryNewsItem[];
  sourceName: string;
  usedRegionalFallback?: boolean;
}

export const NEWS_CACHE_PREFIX = "food-rescue-culinary-news-v2:";
export const NEWS_CACHE_KEY = "food-rescue-culinary-news-cache-v1";
export const NEWS_TTL_MS = 5 * 60 * 1000; // 5 menit

const ALLOWED_IMAGE_HOSTS = new Set([
  "img.antaranews.com",
  "cdn.antaranews.com",
  "www.antaranews.com",
  "antaranews.com",
  "akcdn.detik.net.id",
  "awsimages.detik.net.id",
  "cdn.detik.net.id",
]);

const CULINARY_STRONG_KEYWORDS = [
  "kuliner",
  "makanan",
  "masakan",
  "resep",
  "hidangan",
  "jajanan",
  "warung",
  "restoran",
  "kafe",
  "bakery",
  "kopi",
  "roti",
  "kue",
  "sambal",
  "soto",
  "bakso",
  "rendang",
  "nasi padang",
  "nasi goreng",
  "rawon",
  "lumpia",
  "gudeg",
  "pempek",
  "gastronomi",
  "chef",
  "dapur",
  "olahan",
  "makan",
  "menu",
  "cemilan",
  "camilan",
  "minuman",
];

const FOOD_SYSTEM_KEYWORDS = [
  "pangan",
  "beras",
  "sayur",
  "buah",
  "rempah",
  "ikan",
  "tempe",
  "tahu",
  "susu",
  "telur",
  "sagu",
  "singkong",
  "pasar tradisional",
  "umkm",
  "gizi",
  "panen",
  "sembako",
  "ketahanan pangan",
];

const WASTE_KEYWORDS = [
  "limbah pangan",
  "sampah makanan",
  "sisa makanan",
  "food waste",
  "food loss",
  "surplus pangan",
  "zero waste",
  "zero-waste",
  "penyelamatan pangan",
  "kompos",
];

const NEGATIVE_KEYWORDS = [
  "politik",
  "pilkada",
  "pemilu",
  "kpu",
  "dpr",
  "partai",
  "kriminal",
  "polresta",
  "polda",
  "polisi",
  "tersangka",
  "korupsi",
  "pembunuhan",
  "narkoba",
  "kecelakaan",
  "gempa",
  "banjir",
  "longsor",
  "sepak bola",
  "liga 1",
  "timnas",
  "olahraga",
  "selebritas",
  "artis",
  "perceraian",
  "disleksia",
  "otak butuh tidur",
  "tren fashion",
  "otomotif",
  "saham",
  "pasar modal",
  "ojk",
  "saldo atm",
  "kenakalan pelajar",
  "kaligrafi",
  "asn",
];

const NATIONAL_FEED_URLS = [
  {
    source: "Detik Food",
    url: "https://api.rss2json.com/v1/api.json?rss_url=" +
      encodeURIComponent("https://food.detik.com/rss"),
  },
  {
    source: "Google News Kuliner",
    url: "https://api.rss2json.com/v1/api.json?rss_url=" +
      encodeURIComponent(
        "https://news.google.com/rss/search?q=kuliner+OR+makanan+khas+Indonesia&hl=id&gl=ID&ceid=ID:id"
      ),
  },
  {
    source: "ANTARA Lifestyle",
    url: "https://api.rss2json.com/v1/api.json?rss_url=" +
      encodeURIComponent("https://www.antaranews.com/rss/lifestyle.xml"),
  },
];

export function getNewsCacheKey(scope: string): string {
  const slug = scope
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${NEWS_CACHE_PREFIX}${slug || "nasional"}`;
}

export function stripHtmlAndSanitize(raw: string, maxLen = 180): string {
  if (typeof raw !== "string") return "";
  const noTags = raw
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
  if (noTags.length <= maxLen) return noTags;
  return `${noTags.slice(0, maxLen - 1).trimEnd()}…`;
}

export function sanitizeExternalUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeAllowedImageUrl(raw: unknown): string | undefined {
  const safe = sanitizeExternalUrl(raw);
  if (!safe) return undefined;
  try {
    const u = new URL(safe);
    if (u.protocol !== "https:") return undefined;
    if (!ALLOWED_IMAGE_HOSTS.has(u.hostname.toLowerCase())) return undefined;
    return safe;
  } catch {
    return undefined;
  }
}

export function scoreCulinaryRelevance(item: {
  title: string;
  snippet: string;
}): { score: number; topicLabel: CulinaryTopicLabel | null } {
  const hay = `${item.title} ${item.snippet}`.toLowerCase();
  let wasteHits = 0;
  let culinaryHits = 0;
  let foodHits = 0;
  let negHits = 0;

  for (const kw of WASTE_KEYWORDS) {
    if (hay.includes(kw)) wasteHits += 1;
  }
  for (const kw of CULINARY_STRONG_KEYWORDS) {
    if (hay.includes(kw)) culinaryHits += 1;
  }
  for (const kw of FOOD_SYSTEM_KEYWORDS) {
    if (hay.includes(kw)) foodHits += 1;
  }
  for (const kw of NEGATIVE_KEYWORDS) {
    if (hay.includes(kw)) negHits += 1;
  }

  const positiveScore = wasteHits * 4 + culinaryHits * 3 + foodHits * 2;
  const totalScore = positiveScore - negHits * 5;

  if (totalScore <= 0 || positiveScore === 0) {
    return { score: totalScore, topicLabel: null };
  }
  if (wasteHits > 0) return { score: totalScore, topicLabel: "Limbah Pangan" };
  if (culinaryHits > 0) return { score: totalScore, topicLabel: "Kuliner" };
  return { score: totalScore, topicLabel: "Pangan" };
}

export function scoreFoodRelevance(item: {
  title: string;
  snippet: string;
}): number {
  return Math.max(0, scoreCulinaryRelevance(item).score);
}

export function deduplicateNews(items: CulinaryNewsItem[]): CulinaryNewsItem[] {
  const seenUrl = new Set<string>();
  const seenTitle = new Set<string>();
  const out: CulinaryNewsItem[] = [];
  for (const item of items) {
    const normUrl = item.url.split("?")[0].toLowerCase().replace(/\/$/, "");
    const normTitle = item.title
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 56);
    if (seenUrl.has(normUrl) || (normTitle && seenTitle.has(normTitle))) {
      continue;
    }
    seenUrl.add(normUrl);
    if (normTitle) seenTitle.add(normTitle);
    out.push(item);
  }
  return out;
}

interface RawRss2JsonResponse {
  status?: string;
  feed?: { title?: string };
  items?: Array<{
    title?: unknown;
    pubDate?: unknown;
    link?: unknown;
    guid?: unknown;
    description?: unknown;
    content?: unknown;
    thumbnail?: unknown;
    enclosure?: { link?: unknown; thumbnail?: unknown };
  }>;
}

export function parseRss2JsonPayload(
  payload: unknown,
  fallbackSource = "Detik Food"
): CulinaryNewsItem[] {
  if (!payload || typeof payload !== "object") return [];
  const data = payload as RawRss2JsonResponse;
  if (data.status !== "ok" || !Array.isArray(data.items)) return [];

  const out: CulinaryNewsItem[] = [];
  for (let i = 0; i < data.items.length; i++) {
    const it = data.items[i];
    const rawTitle = stripHtmlAndSanitize(String(it.title ?? ""), 150);
    const url = sanitizeExternalUrl(it.link);
    if (!rawTitle || !url) continue;

    // Google News sering menambahkan " - Nama Media" di akhir judul
    let title = rawTitle;
    let sourceLabel = fallbackSource;
    if (fallbackSource.includes("Google News") && rawTitle.includes(" - ")) {
      const parts = rawTitle.split(" - ");
      const maybeMedia = parts.pop()?.trim();
      if (maybeMedia && maybeMedia.length <= 36) {
        sourceLabel = maybeMedia;
        title = parts.join(" - ").trim();
      }
    }

    const rawDesc =
      typeof it.description === "string" && it.description.trim()
        ? it.description
        : String(it.content ?? "");
    const snippet =
      stripHtmlAndSanitize(rawDesc, 155) ||
      "Baca liputan kuliner lengkap pada sumber berita asli.";

    const rawImg =
      it.enclosure?.thumbnail || it.enclosure?.link || it.thumbnail;
    const imageUrl = sanitizeAllowedImageUrl(rawImg);

    const pubRaw = typeof it.pubDate === "string" ? it.pubDate.trim() : "";
    const parsedDate = pubRaw
      ? new Date(pubRaw.replace(" ", "T") + "Z")
      : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const rel = scoreCulinaryRelevance({ title, snippet });
    out.push({
      id: `news-${i}-${url.slice(-14)}`,
      title,
      source: sourceLabel,
      url,
      publishedAt,
      snippet,
      imageUrl,
      topicLabel: rel.topicLabel ?? "Kuliner",
    });
  }
  return out;
}

export function readNewsCache(scope = "nasional"): NewsCachePayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getNewsCacheKey(scope));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as NewsCachePayload;
    if (
      typeof parsed?.fetchedAt === "number" &&
      Array.isArray(parsed?.items)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeNewsCache(
  payload: NewsCachePayload,
  scope = "nasional"
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getNewsCacheKey(scope), JSON.stringify(payload));
  } catch {
    // Abaikan jika localStorage penuh
  }
}

async function fetchRssFeedWithTimeout(
  url: string,
  source: string,
  timeoutMs = 6000
): Promise<CulinaryNewsItem[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { cache: "no-store", signal: ctrl.signal });
    if (!res.ok) return [];
    const json: unknown = await res.json();
    return parseRss2JsonPayload(json, source);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchCulinaryNewsByScope(
  scope: "nasional" | string = "nasional",
  force = false
): Promise<{
  items: CulinaryNewsItem[];
  fetchedAt: number;
  fromCache: boolean;
  offline: boolean;
  sourceName: string;
  usedRegionalFallback: boolean;
}> {
  const isNational = !scope || scope.toLowerCase() === "nasional";
  const cacheScope = isNational ? "nasional" : scope;
  const cached = readNewsCache(cacheScope);
  const now = Date.now();

  if (
    !force &&
    cached &&
    now - cached.fetchedAt < NEWS_TTL_MS &&
    cached.items.length > 0
  ) {
    return {
      items: cached.items,
      fetchedAt: cached.fetchedAt,
      fromCache: true,
      offline: false,
      sourceName: cached.sourceName,
      usedRegionalFallback: Boolean(cached.usedRegionalFallback),
    };
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    if (cached && cached.items.length > 0) {
      return {
        items: cached.items,
        fetchedAt: cached.fetchedAt,
        fromCache: true,
        offline: true,
        sourceName: cached.sourceName,
        usedRegionalFallback: Boolean(cached.usedRegionalFallback),
      };
    }
    throw new Error("Perangkat sedang luring dan belum ada cache berita.");
  }

  // Ambil feed nasional kuliner teruji
  const feedResults = await Promise.all(
    NATIONAL_FEED_URLS.map((f) => fetchRssFeedWithTimeout(f.url, f.source))
  );
  const allNational = deduplicateNews(feedResults.flat()).filter((item) => {
    // Detik Food sudah 100% kuliner; tetap jalankan penyaring negatif
    const rel = scoreCulinaryRelevance(item);
    return rel.score > 0;
  });

  if (isNational) {
    const sorted = [...allNational]
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
      .slice(0, 12);
    if (sorted.length === 0) {
      if (cached && cached.items.length > 0) {
        return {
          items: cached.items,
          fetchedAt: cached.fetchedAt,
          fromCache: true,
          offline: false,
          sourceName: cached.sourceName,
          usedRegionalFallback: false,
        };
      }
      throw new Error(
        "Sumber RSS kuliner nasional belum merespons. Coba segarkan kembali."
      );
    }
    const payload: NewsCachePayload = {
      fetchedAt: now,
      items: sorted,
      sourceName: "Detik Food & Google News Kuliner",
      usedRegionalFallback: false,
    };
    writeNewsCache(payload, "nasional");
    return {
      items: sorted,
      fetchedAt: now,
      fromCache: false,
      offline: false,
      sourceName: payload.sourceName,
      usedRegionalFallback: false,
    };
  }

  // Mode Provinsi Terpilih:
  // 1. Coba Google News RSS spesifik provinsi + 2. Cocokkan alias provinsi pada feed nasional
  const regionalQueryUrl =
    "https://api.rss2json.com/v1/api.json?rss_url=" +
    encodeURIComponent(
      `https://news.google.com/rss/search?q=kuliner+${scope.replace(/\s+/g, "+")}&hl=id&gl=ID&ceid=ID:id`
    );
  const regionalRaw = await fetchRssFeedWithTimeout(
    regionalQueryUrl,
    "Google News Daerah",
    5000
  );
  const regionalLive = deduplicateNews([
    ...regionalRaw.filter((i) => scoreCulinaryRelevance(i).score > 0),
    ...allNational.filter((i) =>
      matchesProvinceAliases(`${i.title} ${i.snippet}`, scope)
    ),
  ]).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  let finalItems = regionalLive.slice(0, 8);
  let usedRegionalFallback = false;

  if (finalItems.length < 2) {
    usedRegionalFallback = true;
    const digests = getCuratedRegionalDigests(scope).map((d, idx) => ({
      id: `curated-${scope.toLowerCase().replace(/\s+/g, "-")}-${idx}`,
      title: d.title,
      source: d.source,
      url: d.url,
      publishedAt: new Date(now - (idx + 1) * 3600_000).toISOString(),
      snippet: d.snippet,
      topicLabel: d.topicLabel,
      isCuratedFallback: true,
    }));
    finalItems = deduplicateNews([...finalItems, ...digests]).slice(0, 6);
  }

  const payload: NewsCachePayload = {
    fetchedAt: now,
    items: finalItems,
    sourceName: usedRegionalFallback
      ? `Sorotan Kuliner ${scope}`
      : `Berita Kuliner ${scope}`,
    usedRegionalFallback,
  };
  writeNewsCache(payload, cacheScope);

  return {
    items: finalItems,
    fetchedAt: now,
    fromCache: false,
    offline: false,
    sourceName: payload.sourceName,
    usedRegionalFallback,
  };
}

/** Alias kompatibilitas untuk kode lama */
export async function fetchCulinaryNewsLive(force = false) {
  return fetchCulinaryNewsByScope("nasional", force);
}

export function formatRelativeTimeId(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "Baru saja";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} hari lalu`;
}

export function formatUpdatedWib(timestamp: number): string {
  try {
    const d = new Date(timestamp);
    const jam = d.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    });
    return `Diperbarui ${jam} WIB`;
  } catch {
    return "Diperbarui baru saja";
  }
}
