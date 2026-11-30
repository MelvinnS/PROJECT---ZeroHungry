import test from "node:test";
import assert from "node:assert/strict";
import {
  parseRss2JsonPayload,
  sanitizeAllowedImageUrl,
  sanitizeExternalUrl,
  scoreFoodRelevance,
  stripHtmlAndSanitize,
} from "../lib/culinary-news";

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
  const items = parseRss2JsonPayload({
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
  });
  assert.equal(items.length, 1);
  assert.equal(items[0].source, "ANTARA News");
  assert.ok(items[0].imageUrl?.includes("img.antaranews.com"));
  assert.ok(scoreFoodRelevance(items[0]) >= 4);
});
