"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Captions,
  Clock,
  Film,
  Link2,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { GlassSelect } from "@/components/admin/ui/GlassSelect";
import { useToast } from "@/components/admin/ui/ToastProvider";
import {
  MAX_VIDEO_SIZE_BYTES,
  mediaAdapter,
  parseVideoEmbedUrl,
  validateVideoFile,
} from "@/lib/admin/data/media";
import type {
  EducationAudience,
  VideoMetadataContract,
} from "@/lib/admin/data/education-types";
import { VideoPreviewPlayer } from "@/components/admin/features/education/VideoPreviewPlayer";

interface VideoEditorSectionProps {
  value: VideoMetadataContract;
  title: string;
  onChange: (next: VideoMetadataContract) => void;
  onThumbnailCaptured?: (dataUrl: string) => void;
  ingredientOptions: string[];
}

function formatDurationMmSs(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds)) return "00:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function VideoEditorSection({
  value,
  title,
  onChange,
  onThumbnailCaptured,
  ingredientOptions,
}: VideoEditorSectionProps) {
  const { showToast } = useToast();
  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const vttInputRef = useRef<HTMLInputElement>(null);
  const uploadCancelledRef = useRef(false);

  const [embedInput, setEmbedInput] = useState(value.externalUrl ?? "");
  const [embedError, setEmbedError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | undefined>(undefined);

  // Sinkronkan input tautan bila item yang dimuat berubah
  const [prevExternalUrl, setPrevExternalUrl] = useState(value.externalUrl);
  if (value.externalUrl !== prevExternalUrl) {
    setPrevExternalUrl(value.externalUrl);
    setEmbedInput(value.externalUrl ?? "");
    setEmbedError(null);
  }

  // Muat Blob video lokal dari IndexedDB secara asinkron bila mediaId tersedia
  useEffect(() => {
    let active = true;
    let createdUrl: string | undefined;

    if (value.sourceType === "upload" && value.mediaId) {
      mediaAdapter.getVideoBlob(value.mediaId).then((blob) => {
        if (!active || !blob) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      });
    } else {
      Promise.resolve().then(() => {
        if (active) setObjectUrl(undefined);
      });
    }

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [value.sourceType, value.mediaId]);

  const extractMetadataFromUrl = (
    srcUrl: string,
    baseMeta: VideoMetadataContract
  ) => {
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.muted = true;
    probe.playsInline = true;
    probe.src = srcUrl;

    probe.onloadedmetadata = () => {
      const durationSeconds = Number.isFinite(probe.duration)
        ? Math.round(probe.duration)
        : undefined;
      const seekTarget =
        durationSeconds && durationSeconds > 2
          ? Math.min(1.5, durationSeconds / 3)
          : 0.2;
      probe.currentTime = seekTarget;
      probe.onseeked = () => {
        let capturedThumb: string | undefined;
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 640;
          canvas.height = 360;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(probe, 0, 0, canvas.width, canvas.height);
            capturedThumb = canvas.toDataURL("image/jpeg", 0.82);
          }
        } catch {
          capturedThumb = undefined;
        }
        onChange({
          ...baseMeta,
          durationSeconds,
          thumbnailUrl: capturedThumb ?? baseMeta.thumbnailUrl,
        });
        if (capturedThumb && onThumbnailCaptured) {
          onThumbnailCaptured(capturedThumb);
        }
      };
    };
  };

  const handleVideoFile = async (file: File) => {
    uploadCancelledRef.current = false;
    setUploadProgress(5);

    const validation = await validateVideoFile(file);
    if (!validation.ok) {
      setUploadProgress(null);
      showToast({ message: validation.error, tone: "warning" });
      return;
    }

    // Simulasi progres unggah bertahap dengan tombol batal
    for (const pct of [25, 55, 80]) {
      if (uploadCancelledRef.current) {
        setUploadProgress(null);
        return;
      }
      setUploadProgress(pct);
      await new Promise((r) => setTimeout(r, 90));
    }

    if (uploadCancelledRef.current) {
      setUploadProgress(null);
      return;
    }

    const mediaId = `vid-${Date.now()}`;
    try {
      await mediaAdapter.saveVideoBlob(mediaId, file);
    } catch {
      setUploadProgress(null);
      showToast({
        message: "Gagal menyimpan video ke IndexedDB peramban.",
        tone: "warning",
      });
      return;
    }

    if (uploadCancelledRef.current) {
      await mediaAdapter.deleteVideoBlob(mediaId).catch(() => undefined);
      setUploadProgress(null);
      return;
    }

    setUploadProgress(100);
    const localUrl = URL.createObjectURL(file);
    setObjectUrl(localUrl);

    const nextMeta: VideoMetadataContract = {
      ...value,
      sourceType: "upload",
      mediaId,
      fileName: file.name,
      fileSizeBytes: file.size,
      mimeType: validation.mime,
      externalUrl: undefined,
      embedUrl: undefined,
    };
    onChange(nextMeta);
    extractMetadataFromUrl(localUrl, nextMeta);
    window.setTimeout(() => setUploadProgress(null), 350);
    showToast({
      message: "Video berhasil disimpan di peramban ini.",
      tone: "success",
    });
  };

  const handleApplyEmbed = () => {
    const parsed = parseVideoEmbedUrl(embedInput);
    if (!parsed.ok) {
      setEmbedError(parsed.error);
      return;
    }
    setEmbedError(null);
    onChange({
      ...value,
      sourceType: "embed",
      externalUrl: embedInput.trim(),
      embedUrl: parsed.embedUrl,
      mediaId: undefined,
      fileName: undefined,
      fileSizeBytes: undefined,
      mimeType: undefined,
    });
    showToast({
      message: `Tautan ${parsed.provider === "youtube" ? "YouTube" : "Vimeo"} privasi diterapkan.`,
      tone: "success",
    });
  };

  const maxMb = Math.round(MAX_VIDEO_SIZE_BYTES / (1024 * 1024));

  return (
    <div className="space-y-3 rounded-[14px] border border-[var(--border)] bg-[var(--bg-soft)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
          <Film className="h-3.5 w-3.5 text-[#1E6B43]" aria-hidden="true" />
          <span>Pengaturan Video Edukasi</span>
        </div>
        <div className="inline-flex rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] p-0.5">
          <button
            type="button"
            onClick={() => onChange({ ...value, sourceType: "upload" })}
            className={`h-[26px] rounded-[8px] px-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
              value.sourceType === "upload"
                ? "bg-[#1E6B43] text-white"
                : "text-muted hover:text-ink"
            }`}
          >
            Unggah File
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...value, sourceType: "embed" })}
            className={`h-[26px] rounded-[8px] px-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
              value.sourceType === "embed"
                ? "bg-[#1E6B43] text-white"
                : "text-muted hover:text-ink"
            }`}
          >
            Tautan YouTube/Vimeo
          </button>
        </div>
      </div>

      {value.sourceType === "upload" ? (
        <div className="space-y-2">
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleVideoFile(f);
              e.currentTarget.value = "";
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-dashed border-[var(--border)] bg-[var(--bg-card)] p-2.5">
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-ink truncate">
                {value.fileName ? value.fileName : "Pilih berkas video lokal"}
              </p>
              <p className="text-[11px] text-muted">
                Format MP4, WebM, MOV (validasi magic-bytes) • Maks. {maxMb} MB
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <GlassButton
                variant="outline"
                onClick={() => videoInputRef.current?.click()}
                className="h-[30px] px-2.5 text-[11px] whitespace-nowrap"
              >
                <Upload className="h-3 w-3" aria-hidden="true" />
                {value.fileName ? "Ganti Video" : "Pilih Video"}
              </GlassButton>
              {value.mediaId ? (
                <GlassButton
                  variant="ghost"
                  onClick={() => {
                    if (value.mediaId) {
                      void mediaAdapter.deleteVideoBlob(value.mediaId);
                    }
                    setObjectUrl(undefined);
                    onChange({
                      ...value,
                      mediaId: undefined,
                      fileName: undefined,
                      fileSizeBytes: undefined,
                      mimeType: undefined,
                      durationSeconds: undefined,
                    });
                  }}
                  aria-label="Hapus video lokal"
                  className="h-[30px] w-[30px] text-[#D92D20]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </GlassButton>
              ) : null}
            </div>
          </div>

          {uploadProgress !== null ? (
            <div className="space-y-1.5 rounded-[10px] bg-[var(--bg-card)] p-2.5 border border-[var(--border)]">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-ink">
                  Memvalidasi &amp; menyimpan ke IndexedDB... {uploadProgress}%
                </span>
                <button
                  type="button"
                  onClick={() => {
                    uploadCancelledRef.current = true;
                    setUploadProgress(null);
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[#D92D20] cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Batalkan
                </button>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-soft)]">
                <div
                  className="h-full bg-[#1E6B43] transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          ) : null}

          <p className="rounded-[8px] bg-[#FEF3C7]/70 px-2.5 py-1.5 text-[11px] font-medium text-[#92400E] dark:bg-[#78350F]/30 dark:text-[#FDE68A]">
            Disimpan di peramban ini; belum bisa dilihat pengguna sampai backend
            tersambung.
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          <label
            htmlFor="edu-video-url"
            className="block text-[11px] font-semibold text-ink"
          >
            Tautan YouTube atau Vimeo (sematan mode privasi)
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Link2
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted"
                aria-hidden="true"
              />
              <input
                id="edu-video-url"
                type="url"
                value={embedInput}
                onChange={(e) => setEmbedInput(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... atau https://vimeo.com/..."
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] pl-8 pr-2.5 text-[12px] text-ink"
              />
            </div>
            <GlassButton
              variant="outline"
              onClick={handleApplyEmbed}
              className="h-[34px] px-3 text-[11px] whitespace-nowrap shrink-0"
            >
              Terapkan
            </GlassButton>
          </div>
          {embedError ? (
            <p className="text-[11px] text-[#D92D20]">{embedError}</p>
          ) : value.embedUrl ? (
            <p className="text-[11px] text-[#1E6B43] truncate">
              Sematan aktif: {value.embedUrl}
            </p>
          ) : null}
        </div>
      )}

      {/* Pratinjau Video Langsung */}
      {objectUrl || value.embedUrl ? (
        <VideoPreviewPlayer
          src={value.sourceType === "upload" ? objectUrl : undefined}
          embedUrl={value.sourceType === "embed" ? value.embedUrl : undefined}
          poster={value.thumbnailUrl}
          title={title || "Pratinjau Video Edukasi"}
          vttText={value.vttSubtitleText}
        />
      ) : null}

      {/* Metadata Video */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label
            htmlFor="edu-video-duration"
            className="block text-[11px] font-semibold text-ink mb-1"
          >
            Durasi Video ({formatDurationMmSs(value.durationSeconds)})
          </label>
          <div className="relative">
            <Clock
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted"
              aria-hidden="true"
            />
            <input
              id="edu-video-duration"
              type="number"
              min={0}
              value={value.durationSeconds ?? ""}
              onChange={(e) => {
                const n = Number(e.target.value);
                onChange({
                  ...value,
                  durationSeconds:
                    Number.isFinite(n) && n > 0 ? Math.round(n) : undefined,
                });
              }}
              placeholder="Detik (otomatis untuk file)"
              className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] pl-8 pr-2.5 text-[12px] text-ink"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="edu-video-lang"
            className="block text-[11px] font-semibold text-ink mb-1"
          >
            Bahasa Video
          </label>
          <GlassSelect
            id="edu-video-lang"
            ariaLabel="Bahasa video"
            value={value.language}
            onChange={(val) =>
              onChange({ ...value, language: val as "id" | "en" })
            }
            options={[
              { value: "id", label: "Bahasa Indonesia" },
              { value: "en", label: "Bahasa Inggris" },
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label
            htmlFor="edu-video-audience"
            className="block text-[11px] font-semibold text-ink mb-1"
          >
            Audiens Kontrak Video
          </label>
          <GlassSelect
            id="edu-video-audience"
            ariaLabel="Audiens kontrak video"
            value={value.audience}
            onChange={(val) =>
              onChange({ ...value, audience: val as EducationAudience })
            }
            options={[
              { value: "Umum", label: "Umum" },
              { value: "Relawan", label: "Relawan" },
              { value: "Mitra Usaha", label: "Mitra Usaha" },
              { value: "Keluarga", label: "Keluarga" },
            ]}
          />
        </div>

        <div>
          <label
            htmlFor="edu-video-ingredient"
            className="block text-[11px] font-semibold text-ink mb-1"
          >
            Bahan Pangan Terkait
          </label>
          <GlassSelect
            id="edu-video-ingredient"
            ariaLabel="Bahan pangan terkait"
            searchable
            value={value.relatedIngredientName ?? ""}
            onChange={(val) =>
              onChange({
                ...value,
                relatedIngredientName: val || undefined,
              })
            }
            options={[
              { value: "", label: "Tidak ditautkan" },
              ...ingredientOptions.map((name) => ({
                value: name,
                label: name,
              })),
            ]}
          />
        </div>
      </div>

      {/* Thumbnail & Takarir .vtt */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-ink truncate">
              Thumbnail Video
            </p>
            <p className="text-[10px] text-muted truncate">
              {value.thumbnailUrl ? "Tersedia (frame/kustom)" : "Belum ada"}
            </p>
          </div>
          <input
            ref={thumbInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const reader = new FileReader();
              reader.onload = () => {
                const url = String(reader.result ?? "");
                onChange({ ...value, thumbnailUrl: url });
                if (onThumbnailCaptured) onThumbnailCaptured(url);
              };
              reader.readAsDataURL(f);
            }}
          />
          <GlassButton
            variant="outline"
            onClick={() => thumbInputRef.current?.click()}
            className="h-[28px] px-2 text-[11px] shrink-0 whitespace-nowrap"
          >
            <Camera className="h-3 w-3" aria-hidden="true" />
            Unggah
          </GlassButton>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-ink truncate">
              Takarir (.vtt)
            </p>
            <p className="text-[10px] text-muted truncate">
              {value.vttFileName ? value.vttFileName : "Opsional (aksesibilitas)"}
            </p>
          </div>
          <input
            ref={vttInputRef}
            type="file"
            accept=".vtt,text/vtt"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const reader = new FileReader();
              reader.onload = () => {
                onChange({
                  ...value,
                  vttFileName: f.name,
                  vttSubtitleText: String(reader.result ?? ""),
                });
              };
              reader.readAsText(f);
            }}
          />
          <GlassButton
            variant="outline"
            onClick={() => vttInputRef.current?.click()}
            className="h-[28px] px-2 text-[11px] shrink-0 whitespace-nowrap"
          >
            <Captions className="h-3 w-3" aria-hidden="true" />
            {value.vttFileName ? "Ganti" : "Unggah"}
          </GlassButton>
        </div>
      </div>

      {/* Resep Terkait & Transkrip */}
      <div>
        <label
          htmlFor="edu-video-recipe"
          className="block text-[11px] font-semibold text-ink mb-1"
        >
          Tautan / Judul Resep Terkait (opsional)
        </label>
        <input
          id="edu-video-recipe"
          type="text"
          value={value.relatedRecipeTitle ?? ""}
          onChange={(e) =>
            onChange({
              ...value,
              relatedRecipeTitle: e.target.value || undefined,
            })
          }
          placeholder="Contoh: Nugget Batang Bayam Tempe"
          className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-[12px] text-ink"
        />
      </div>

      <div>
        <label
          htmlFor="edu-video-transcript"
          className="block text-[11px] font-semibold text-ink mb-1"
        >
          Transkrip Video (opsional)
        </label>
        <textarea
          id="edu-video-transcript"
          rows={2}
          value={value.transcript ?? ""}
          onChange={(e) =>
            onChange({
              ...value,
              transcript: e.target.value || undefined,
            })
          }
          placeholder="Ringkasan atau transkrip lisan untuk pembaca tunarungu & pencarian..."
          className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] p-2 text-[12px] text-ink"
        />
      </div>
    </div>
  );
}
