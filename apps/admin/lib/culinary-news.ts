/**
 * Berita Kuliner & Pangan Nusantara (Client-direct, tanpa proxy/backend)
 * Sumber utama: RSS resmi ANTARA News (terkini & lifestyle) via api.rss2json.com
 * (CORS aktif untuk browser, gratis tanpa kunci rahasia, batas 120 req/jam).
 * Catatan produksi: lihat apps/admin/docs/BACKEND-DITUNDA.md (agregator server).
 */

export interface CulinaryNewsItem {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string; // ISO
  snippet: string;
  imageUrl?: string;
}

export interface NewsCachePayload {
  fetchedAt: number;
  items: CulinaryNewsItem[];
  sourceName: string;
}

export const NEWS_CACHE_KEY = "food-rescue-culinary-news-cache-v1";
export const NEWS_TTL_MS = 5 * 60 * 1000; // 5 menit

const ALLOWED_IMAGE_HOSTS = new Set([
  "img.antaranews.com",
  "cdn.antaranews.com",
  "www.antaranews.com",
  "antaranews.com",
]);

const FOOD_KEYWORDS = [
  "kuliner",
  "pangan",
  "makanan",
  "masakan",
  "limbah",
  "sampah makanan",
  "beras",
  "ikan",
  "perikanan",
  "pertanian",
  "petani",
  "nelayan",
  "panen",
  "pasar",
  "gizi",
  "sayur",
  "buah",
  "rempah",
  "kopi",
  "sagu",
  "singkong",
  "umkm",
  "warung",
  "restoran",
  "dapur",
  "gastronomi",
  "sembako",
  "ketahanan",
  "bapanas",
  "bulog",
  "kkp",
];

const FEED_URLS = [
  "https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fwww.antaranews.com%2Frss%2Flifestyle.xml",
  "https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fwww.antaranews.com%2Frss%2Fterkini.xml",
];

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
  fallbackSource = "ANTARA News"
): CulinaryNewsItem[] {
  if (!payload || typeof payload !== "object") return [];
  const data = payload as RawRss2JsonResponse;
  if (data.status !== "ok" || !Array.isArray(data.items)) return [];

  const sourceLabel =
    typeof data.feed?.title === "string" && data.feed.title.trim()
      ? stripHtmlAndSanitize(data.feed.title.replace(/^.*-\s*/, ""), 40)
      : fallbackSource;

  const out: CulinaryNewsItem[] = [];
  for (let i = 0; i < data.items.length; i++) {
    const it = data.items[i];
    const title = stripHtmlAndSanitize(String(it.title ?? ""), 140);
    const url = sanitizeExternalUrl(it.link);
    if (!title || !url) continue;

    const rawDesc =
      typeof it.content === "string" && it.content.trim()
        ? it.content
        : String(it.description ?? "");
    const snippet = stripHtmlAndSanitize(rawDesc, 160);

    const rawImg =
      it.enclosure?.thumbnail || it.enclosure?.link || it.thumbnail;
    const imageUrl = sanitizeAllowedImageUrl(rawImg);

    const pubRaw = typeof it.pubDate === "string" ? it.pubDate.trim() : "";
    const parsedDate = pubRaw ? new Date(pubRaw.replace(" ", "T") + "Z") : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    out.push({
      id: `news-${i}-${url.slice(-16)}`,
      title,
      source: sourceLabel || fallbackSource,
      url,
      publishedAt,
      snippet: snippet || "Baca artikel selengkapnya pada sumber berita asli.",
      imageUrl,
    });
  }
  return out;
}

export function scoreFoodRelevance(item: CulinaryNewsItem): number {
  const hay = `${item.title} ${item.snippet}`.toLowerCase();
  let score = 0;
  for (const kw of FOOD_KEYWORDS) {
    if (hay.includes(kw)) score += 2;
  }
  return score;
}

export function readNewsCache(): NewsCachePayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(NEWS_CACHE_KEY);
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

export function writeNewsCache(payload: NewsCachePayload): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Abaikan jika localStorage penuh
  }
}

export async function fetchCulinaryNewsLive(
  force = false
): Promise<{
  items: CulinaryNewsItem[];
  fetchedAt: number;
  fromCache: boolean;
  offline: boolean;
}> {
  const cached = readNewsCache();
  const now = Date.now();
  if (!force && cached && now - cached.fetchedAt < NEWS_TTL_MS && cached.items.length > 0) {
    return {
      items: cached.items,
      fetchedAt: cached.fetchedAt,
      fromCache: true,
      offline: false,
    };
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    if (cached && cached.items.length > 0) {
      return {
        items: cached.items,
        fetchedAt: cached.fetchedAt,
        fromCache: true,
        offline: true,
      };
    }
    throw new Error("Perangkat sedang luring dan belum ada cache berita.");
  }

  const collected: CulinaryNewsItem[] = [];
  const seenUrls = new Set<string>();

  for (const feedUrl of FEED_URLS) {
    try {
      const res = await fetch(feedUrl, { cache: "no-store" });
      if (!res.ok) continue;
      const json: unknown = await res.json();
      const parsed = parseRss2JsonPayload(json, "ANTARA News");
      for (const item of parsed) {
        if (!seenUrls.has(item.url)) {
          seenUrls.add(item.url);
          collected.push(item);
        }
      }
    } catch {
      // Lanjut ke feed berikutnya
    }
  }

  if (collected.length === 0) {
    if (cached && cached.items.length > 0) {
      return {
        items: cached.items,
        fetchedAt: cached.fetchedAt,
        fromCache: true,
        offline: true,
      };
    }
    throw new Error("Tidak dapat memuat berita terkini saat ini.");
  }

  // Prioritaskan berita bertopik kuliner/pangan/limbah/ketahanan pangan
  collected.sort((a, b) => {
    const scoreDiff = scoreFoodRelevance(b) - scoreFoodRelevance(a);
    if (scoreDiff !== 0) return scoreDiff;
    return b.publishedAt.localeCompare(a.publishedAt);
  });

  const topItems = collected.slice(0, 12);
  const payload: NewsCachePayload = {
    fetchedAt: now,
    items: topItems,
    sourceName: "ANTARA News",
  };
  writeNewsCache(payload);

  return {
    items: topItems,
    fetchedAt: now,
    fromCache: false,
    offline: false,
  };
}

export function formatRelativeTimeId(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "Baru saja";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} hari lalu`;
}

export function formatUpdatedWib(ts: number): string {
  try {
    const d = new Date(ts);
    const hhmm = new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    }).format(d);
    return `Diperbarui ${hhmm} WIB`;
  } catch {
    return "Baru diperbarui";
  }
}
