import test from "node:test";
import assert from "node:assert/strict";
import {
  deduplicateNews,
  getNewsCacheKey,
  parseRss2JsonPayload,
  sanitizeAllowedImageUrl,
  sanitizeExternalUrl,
  scoreCulinaryRelevance,
  scoreFoodRelevance,
  stripHtmlAndSanitize,
} from "../../lib/admin/culinary-news";
import {
  PROVINCE_ALIASES,
  getProvinceAliases,
  matchesProvinceAliases,
} from "../../lib/admin/data/province-aliases";

test("Berita Kuliner: sanitasi HTML, script tag, dan URL berbahaya", () => {
  const clean = stripHtmlAndSanitize(
    '<script>alert(1)</script><p>Festival <b>Kuliner</b> Nusantara &amp; Pangan</p>'
  );
  assert.equal(clean, "Festival Kuliner Nusantara & Pangan");
  assert.equal(sanitizeExternalUrl("javascript:alert(1)"), null);
  assert.equal(sanitizeExternalUrl("data:text/html,hi"), null);
  assert.equal(
    sanitizeExternalUrl("https://www.antaranews.com/berita/123"),
    "https://www.antaranews.com/berita/123"
  );
});

test("Berita Kuliner: allowlist domain gambar eksternal", () => {
  assert.equal(
    sanitizeAllowedImageUrl("https://img.antaranews.com/cache/800x533/foto.jpg"),
    "https://img.antaranews.com/cache/800x533/foto.jpg"
  );
  assert.equal(
    sanitizeAllowedImageUrl("https://evil.example.com/track.png"),
    undefined
  );
  assert.equal(
    sanitizeAllowedImageUrl("http://img.antaranews.com/insecure.jpg"),
    undefined
  );
});

test("Berita Kuliner: parser skema rss2json dan skor relevansi pangan", () => {
  const items = parseRss2JsonPayload(
    {
      status: "ok",
      feed: { title: "Berita Terkini - ANTARA News" },
      items: [
        {
          title: "Inovasi Olahan Pangan Lokal Tekan Limbah Kuliner",
          link: "https://www.antaranews.com/berita/999",
          pubDate: "2026-11-30 05:50:00",
          description: "<img src='x'>Upaya menekan limbah pangan di pasar tradisional.",
          enclosure: { link: "https://img.antaranews.com/cache/test.jpg" },
        },
        {
          title: "Tautan Berbahaya",
          link: "javascript:void(0)",
          pubDate: "2026-11-30 05:50:00",
        },
      ],
    },
    "ANTARA News"
  );
  assert.equal(items.length, 1);
  assert.equal(items[0].source, "ANTARA News");
  assert.ok(items[0].imageUrl?.includes("img.antaranews.com"));
  assert.ok(scoreFoodRelevance(items[0]) >= 4);
});

test("Berita Kuliner: penyaring relevansi positif/negatif, alias 38 provinsi, deduplikasi, dan cache key", () => {
  const culinary = scoreCulinaryRelevance({
    title: "8 Kuliner Khas Surabaya & Rawon Legendaris",
    snippet: "Makanan khas Jawa Timur yang banyak dicari wisatawan.",
  });
  assert.ok(culinary.score > 0);
  assert.equal(culinary.topicLabel, "Kuliner");

  const nonCulinary = scoreCulinaryRelevance({
    title: "OJK: Reformasi Pasar Modal dan Aturan Saham",
    snippet: "Polresta dan DPR bahas kebijakan politik pilkada.",
  });
  assert.ok(nonCulinary.score <= 0);
  assert.equal(nonCulinary.topicLabel, null);

  // 38 provinsi di tabel alias
  assert.equal(Object.keys(PROVINCE_ALIASES).length, 38);
  assert.ok(getProvinceAliases("Jawa Tengah").includes("semarang"));
  assert.equal(
    matchesProvinceAliases("Festival Lumpia Semarang & Nasi Liwet Solo", "Jawa Tengah"),
    true
  );
  assert.equal(
    matchesProvinceAliases("Festival Lumpia Semarang & Nasi Liwet Solo", "Jawa Timur"),
    false
  );

  // Cache key terpisah per provinsi
  assert.notEqual(getNewsCacheKey("Jawa Timur"), getNewsCacheKey("Jawa Tengah"));
  assert.notEqual(getNewsCacheKey("nasional"), getNewsCacheKey("Jawa Timur"));

  // Deduplikasi judul & URL
  const deduped = deduplicateNews([
    {
      id: "1",
      title: "Rawon Surabaya Masuk Daftar Sup Terbaik",
      source: "Detik Food",
      url: "https://food.detik.com/info-kuliner/d-1?utm=a",
      publishedAt: new Date().toISOString(),
      snippet: "Rawon khas Jatim.",
      topicLabel: "Kuliner",
    },
    {
      id: "2",
      title: "Rawon Surabaya Masuk Daftar Sup Terbaik",
      source: "Google News",
      url: "https://food.detik.com/info-kuliner/d-1?utm=b",
      publishedAt: new Date().toISOString(),
      snippet: "Duplikat.",
      topicLabel: "Kuliner",
    },
  ]);
  assert.equal(deduped.length, 1);
});
