"use client";

export const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB (batas tier gratis)
export const ALLOWED_VIDEO_MIMES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;

export type AllowedVideoMime = (typeof ALLOWED_VIDEO_MIMES)[number];

/**
 * Validasi MIME nyata dari header magic bytes file video (bukan hanya ekstensi).
 */
export async function detectRealVideoMime(
  file: File
): Promise<AllowedVideoMime | null> {
  const slice = file.slice(0, 16);
  const buf = new Uint8Array(await slice.arrayBuffer());
  if (buf.length < 12) return null;

  // WebM / Matroska EBML header: 1A 45 DF A3
  if (
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  ) {
    return "video/webm";
  }

  // ISO Base Media (MP4 / MOV): bytes 4..7 === "ftyp"
  const box = String.fromCharCode(buf[4], buf[5], buf[6], buf[7]);
  if (box === "ftyp") {
    const brand = String.fromCharCode(buf[8], buf[9], buf[10], buf[11]);
    if (brand === "qt  ") return "video/quicktime";
    return "video/mp4";
  }

  return null;
}

export async function validateVideoFile(
  file: File
): Promise<{ ok: true; mime: AllowedVideoMime } | { ok: false; error: string }> {
  if (file.size <= 0) {
    return { ok: false, error: "Berkas video kosong." };
  }
  if (file.size > MAX_VIDEO_SIZE_BYTES) {
    return {
      ok: false,
      error: "Ukuran video melebihi batas 50 MB (tier gratis).",
    };
  }
  const realMime = await detectRealVideoMime(file);
  if (!realMime) {
    return {
      ok: false,
      error:
        "Format video tidak valid. Hanya berkas MP4, WebM, atau MOV asli yang diizinkan.",
    };
  }
  return { ok: true, mime: realMime };
}

export function parseVideoEmbedUrl(
  rawUrl: string
):
  | {
      ok: true;
      provider: "youtube" | "vimeo";
      videoId: string;
      embedUrl: string;
    }
  | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: "Masukkan tautan YouTube atau Vimeo." };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "Format URL tidak valid." };
  }

  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

  // YouTube (watch, youtu.be, shorts, embed)
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtu.be") {
    let id = "";
    if (host === "youtu.be") {
      id = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
    } else if (parsed.pathname.startsWith("/shorts/")) {
      id = parsed.pathname.split("/")[2] ?? "";
    } else if (parsed.pathname.startsWith("/embed/")) {
      id = parsed.pathname.split("/")[2] ?? "";
    } else {
      id = parsed.searchParams.get("v") ?? "";
    }

    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return { ok: false, error: "ID video YouTube tidak ditemukan pada URL." };
    }
    return {
      ok: true,
      provider: "youtube",
      videoId: id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    };
  }

  // Vimeo
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const parts = parsed.pathname.split("/").filter(Boolean);
    const id = parts[parts.length - 1] ?? "";
    if (!/^\d{5,15}$/.test(id)) {
      return { ok: false, error: "ID video Vimeo tidak valid." };
    }
    return {
      ok: true,
      provider: "vimeo",
      videoId: id,
      embedUrl: `https://player.vimeo.com/video/${id}?dnt=1`,
    };
  }

  return {
    ok: false,
    error: "Hanya tautan YouTube atau Vimeo yang didukung.",
  };
}

const DB_NAME = "food-rescue-admin-media";
const STORE_NAME = "videos";

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB tidak tersedia di lingkungan ini."));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const mediaAdapter = {
  async saveVideoBlob(id: string, blob: Blob): Promise<void> {
    const db = await openMediaDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async getVideoBlob(id: string): Promise<Blob | null> {
    const db = await openMediaDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as Blob) ?? null);
      req.onerror = () => reject(req.error);
    });
  },

  async deleteVideoBlob(id: string): Promise<void> {
    const db = await openMediaDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },
};
