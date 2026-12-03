"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bold,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  FileEdit,
  History,
  Italic,
  List,
  ListOrdered,
  MoreVertical,
  Play,
  Plus,
  Quote,
  Search,
  ShieldPlus,
  Strikethrough,
  TrendingUp,
  Underline,
  Upload,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { GlassModal } from "@/components/admin/ui/GlassModal";
import { GlassPopover } from "@/components/admin/ui/GlassPopover";
import { GlassSelect } from "@/components/admin/ui/GlassSelect";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { useAdminStore } from "@/lib/admin/admin-store";
import {
  EDUCATION_STATUS_LABELS,
  INITIAL_EDUCATION_CONTENTS,
  educationContentAdapter,
  estimateReadingTimeMinutes,
  filterEducationItems,
  sanitizeEditorHtml,
  type EducationContentItem,
  type EducationStatus,
  type EducationType,
} from "@/lib/admin/education-content-data";
import type {
  EducationStatusHistoryEntry,
  VideoMetadataContract,
} from "@/lib/admin/data/education-types";
import { mediaAdapter } from "@/lib/admin/data/media";
import { VideoEditorSection } from "@/components/admin/features/education/VideoEditorSection";
import { VideoPreviewPlayer } from "@/components/admin/features/education/VideoPreviewPlayer";

const ITEMS_PER_PAGE = 5;

const TYPE_BADGE_STYLE: Record<EducationType, string> = {
  Panduan: "bg-[var(--mint-100)] text-[#1E6B43]",
  Artikel: "bg-[#E6F4EA] text-[#14532D]",
  Infografis: "bg-[var(--bg-soft)] text-[var(--text-2)]",
  "Tabel Umur Simpan": "bg-[var(--bg-soft)] text-[var(--text-2)]",
  Video: "bg-[#E0F2FE] text-[#0369A1] dark:bg-[#0C4A6E]/40 dark:text-[#7DD3FC]",
};

const STATUS_DOT_STYLE: Record<EducationStatus, string> = {
  published: "bg-[#1E6B43]",
  scheduled: "bg-[#0284C7]",
  pending_review: "bg-[#D97706]",
  draft: "bg-muted/40",
  archived: "bg-muted/25",
};

const DEFAULT_VIDEO_META: VideoMetadataContract = {
  sourceType: "upload",
  language: "id",
  audience: "Umum",
};

function formatWibNow(): string {
  try {
    return `${new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(new Date())} WIB`;
  } catch {
    return "Baru saja (WIB)";
  }
}

function VideoModalPreview({ item }: { item: EducationContentItem }) {
  const [blobUrl, setBlobUrl] = useState<string | undefined>(undefined);
  const video = item.video;

  useEffect(() => {
    let active = true;
    let created: string | undefined;
    if (video?.sourceType === "upload" && video.mediaId) {
      mediaAdapter.getVideoBlob(video.mediaId).then((blob) => {
        if (!active || !blob) return;
        created = URL.createObjectURL(blob);
        setBlobUrl(created);
      });
    } else {
      Promise.resolve().then(() => {
        if (active) setBlobUrl(undefined);
      });
    }
    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [video?.sourceType, video?.mediaId]);

  if (!video) return null;

  return (
    <div className="space-y-2.5 mb-3">
      <VideoPreviewPlayer
        src={video.sourceType === "upload" ? blobUrl : undefined}
        embedUrl={video.sourceType === "embed" ? video.embedUrl : undefined}
        poster={video.thumbnailUrl ?? item.coverUrl}
        title={item.title}
        vttText={video.vttSubtitleText}
      />
      {video.transcript ? (
        <div className="rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] p-2.5 text-[12px] text-[var(--text-2)]">
          <p className="font-semibold text-ink mb-1">Transkrip Video</p>
          <p>{video.transcript}</p>
        </div>
      ) : null}
    </div>
  );
}

export function EducationManagerPage() {
  const { showToast } = useToast();
  const { addAuditLog, profile, ingredients } = useAdminStore();

  const [items, setItems] = useState<EducationContentItem[]>(
    INITIAL_EDUCATION_CONTENTS
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | EducationType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | EducationStatus>(
    "all"
  );
  const [currentPage, setCurrentPage] = useState(1);

  // Editor state
  const [activeId, setActiveId] = useState<string>(
    INITIAL_EDUCATION_CONTENTS[0].id
  );
  const [draftTitle, setDraftTitle] = useState(
    INITIAL_EDUCATION_CONTENTS[0].title
  );
  const [draftCategory, setDraftCategory] = useState<EducationType>(
    INITIAL_EDUCATION_CONTENTS[0].type
  );
  const [draftCover, setDraftCover] = useState(
    INITIAL_EDUCATION_CONTENTS[0].coverUrl
  );
  const [draftTags, setDraftTags] = useState<string[]>(
    INITIAL_EDUCATION_CONTENTS[0].tags
  );
  const [tagInput, setTagInput] = useState("");
  const [draftAudience, setDraftAudience] = useState<
    EducationContentItem["audience"]
  >(INITIAL_EDUCATION_CONTENTS[0].audience);
  const [draftHtml, setDraftHtml] = useState(
    INITIAL_EDUCATION_CONTENTS[0].contentHtml
  );
  const [draftStatus, setDraftStatus] = useState<EducationStatus>(
    INITIAL_EDUCATION_CONTENTS[0].status
  );
  const [draftScheduledAtWib, setDraftScheduledAtWib] = useState<string>(
    INITIAL_EDUCATION_CONTENTS[0].scheduledAtWib ?? ""
  );
  const [draftVideo, setDraftVideo] = useState<VideoMetadataContract>(
    INITIAL_EDUCATION_CONTENTS[0].video ?? DEFAULT_VIDEO_META
  );
  const [draftHistory, setDraftHistory] = useState<
    EducationStatusHistoryEntry[]
  >(INITIAL_EDUCATION_CONTENTS[0].history ?? []);
  const [paragraphFormat, setParagraphFormat] = useState("P");
  const [saveBadgeState, setSaveBadgeState] = useState<
    "saved" | "saving" | "unsaved"
  >("saved");
  const [isDirty, setIsDirty] = useState(false);

  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<EducationContentItem | null>(
    null
  );
  const [menuTarget, setMenuTarget] = useState<EducationContentItem | null>(
    null
  );
  const [menuAnchor, setMenuAnchor] = useState<DOMRect | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EducationContentItem | null>(
    null
  );
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [pendingSelectItem, setPendingSelectItem] =
    useState<EducationContentItem | null>(null);

  const editorRef = useRef<HTMLDivElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const ingredientOptions = useMemo(
    () => Array.from(new Set(ingredients.map((ing) => ing.name))).sort(),
    [ingredients]
  );

  // Hidrasi dari localStorage adapter secara asinkron (Mode Demo)
  useEffect(() => {
    let active = true;
    educationContentAdapter.list().then((stored) => {
      if (active && stored.length > 0) {
        setItems(stored);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Peringatan keluar halaman saat masih ada perubahan belum disimpan
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const persistItems = (next: EducationContentItem[]) => {
    setItems(next);
    void educationContentAdapter.save(next);
  };

  const filtered = useMemo(
    () =>
      filterEducationItems(items, {
        searchQuery,
        typeFilter,
        statusFilter,
      }),
    [items, searchQuery, typeFilter, statusFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedItems = filtered.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const publishedCount = useMemo(
    () => items.filter((i) => i.status === "published").length + 14,
    [items]
  );
  const draftCount = useMemo(
    () => items.filter((i) => i.status === "draft").length + 4,
    [items]
  );
  const totalCount = publishedCount + draftCount;

  const readingMinutes = useMemo(
    () => estimateReadingTimeMinutes(draftHtml),
    [draftHtml]
  );

  const loadIntoEditor = (item: EducationContentItem) => {
    setActiveId(item.id);
    setDraftTitle(item.title);
    setDraftCategory(item.type);
    setDraftCover(item.coverUrl);
    setDraftTags(item.tags);
    setDraftAudience(item.audience);
    setDraftHtml(item.contentHtml);
    setDraftStatus(item.status);
    setDraftScheduledAtWib(item.scheduledAtWib ?? "");
    setDraftVideo(item.video ?? DEFAULT_VIDEO_META);
    setDraftHistory(item.history ?? []);
    setIsDirty(false);
    setSaveBadgeState("saved");
    if (editorRef.current) {
      editorRef.current.innerHTML = sanitizeEditorHtml(item.contentHtml);
    }
  };

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== draftHtml) {
      editorRef.current.innerHTML = sanitizeEditorHtml(draftHtml);
    }
  }, [activeId, draftHtml]);

  const markSaving = () => {
    setIsDirty(true);
    setSaveBadgeState("unsaved");
  };

  const resetForNewContent = () => {
    setActiveId("new");
    setDraftTitle("");
    setDraftCategory("Artikel");
    setDraftCover("/images/katalog/keripik-singkong-renyah.jpg");
    setDraftTags(["Zero Waste"]);
    setDraftAudience("Rumah Tangga");
    setDraftHtml("<p>Tulis materi edukasi penyelamatan pangan di sini...</p>");
    setDraftStatus("draft");
    setDraftScheduledAtWib("");
    setDraftVideo(DEFAULT_VIDEO_META);
    setDraftHistory([]);
    setIsDirty(false);
    setSaveBadgeState("saved");
    if (window.innerWidth < 1024) {
      setMobileEditorOpen(true);
    }
  };

  const handleSave = (overrideStatus?: EducationStatus) => {
    const targetStatus = overrideStatus ?? draftStatus;
    if (draftTitle.trim().length < 4) {
      showToast({
        message: "Judul konten minimal 4 karakter.",
        tone: "warning",
      });
      return;
    }

    if (targetStatus === "scheduled" && !draftScheduledAtWib.trim()) {
      showToast({
        message: "Pilih tanggal dan jam tayang (WIB) untuk konten terjadwal.",
        tone: "warning",
      });
      return;
    }

    if (
      draftCategory === "Video" &&
      targetStatus === "published" &&
      !draftVideo.mediaId &&
      !draftVideo.embedUrl
    ) {
      showToast({
        message:
          "Unggah berkas video atau terapkan tautan YouTube/Vimeo sebelum menerbitkan.",
        tone: "warning",
      });
      return;
    }

    const cleanHtml = sanitizeEditorHtml(
      editorRef.current?.innerHTML ?? draftHtml
    );
    const actor = profile.displayName || "Admin Sirkula";
    const historyEntry: EducationStatusHistoryEntry = {
      status: targetStatus,
      changedBy: actor,
      changedAt: formatWibNow(),
      note:
        targetStatus === "scheduled" && draftScheduledAtWib
          ? `Dijadwalkan ${draftScheduledAtWib.replace("T", " ")} WIB`
          : undefined,
    };
    const nextHistory = [...draftHistory, historyEntry];

    if (activeId === "new") {
      const created: EducationContentItem = {
        id: `edu-${Date.now()}`,
        code: `#EDU-2025-${Math.floor(100 + Math.random() * 899)}`,
        title: draftTitle.trim(),
        summary:
          cleanHtml.replace(/<[^>]+>/g, " ").trim().slice(0, 95) ||
          "Materi edukasi penyelamatan pangan.",
        type: draftCategory,
        status: targetStatus,
        dateLabel: formatWibNow(),
        scheduledAtWib:
          targetStatus === "scheduled" ? draftScheduledAtWib : undefined,
        authorName: actor,
        authorInitials: profile.initials || "AZ",
        coverUrl: draftCover,
        tags: draftTags,
        audience: draftAudience,
        contentHtml: cleanHtml,
        video: draftCategory === "Video" ? draftVideo : undefined,
        history: nextHistory,
        isHighlighted: true,
      };
      persistItems([created, ...items]);
      setActiveId(created.id);
      addAuditLog("Membuat konten edukasi", created.title, "system");
    } else {
      const nextList = items.map((item) =>
        item.id === activeId
          ? {
              ...item,
              title: draftTitle.trim(),
              type: draftCategory,
              coverUrl: draftCover,
              tags: draftTags,
              audience: draftAudience,
              contentHtml: cleanHtml,
              status: targetStatus,
              scheduledAtWib:
                targetStatus === "scheduled" ? draftScheduledAtWib : undefined,
              video: draftCategory === "Video" ? draftVideo : undefined,
              history: nextHistory,
              isHighlighted: true,
            }
          : item
      );
      persistItems(nextList);
      addAuditLog(
        `Mengubah konten (${EDUCATION_STATUS_LABELS[targetStatus]})`,
        draftTitle.trim(),
        "system"
      );
    }

    setDraftStatus(targetStatus);
    setDraftHistory(nextHistory);
    setIsDirty(false);
    setSaveBadgeState("saved");
    setMobileEditorOpen(false);
    showToast({
      message:
        targetStatus === "published"
          ? "Konten edukasi berhasil diterbitkan!"
          : `Konten disimpan dengan status ${EDUCATION_STATUS_LABELS[targetStatus]}.`,
      tone: "success",
    });
  };

  const execFormat = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    setDraftHtml(editorRef.current?.innerHTML ?? "");
    markSaving();
  };

  const insertSanitationBox = () => {
    editorRef.current?.focus();
    const boxHtml = `<div style="background:#E6F4EA;border-left:3px solid #1E6B43;padding:10px 12px;border-radius:8px;margin:8px 0;color:#14532D;"><strong>Catatan Standar Sanitasi Pangan:</strong> Cuci bahan pada air mengalir dan simpan di suhu sesuai SOP.</div><p></p>`;
    document.execCommand("insertHTML", false, boxHtml);
    setDraftHtml(editorRef.current?.innerHTML ?? "");
    markSaving();
  };

  const renderEditorPanel = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#1E6B43]">
            PANEL EDITOR KONTEN AKTIF
          </p>
          <h2 className="mt-0.5 text-[15px] font-semibold text-ink">
            Editor Edukasi
          </h2>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span
            className={`inline-flex h-[20px] items-center gap-1 rounded-full px-2 text-[10px] font-semibold whitespace-nowrap ${
              saveBadgeState === "unsaved"
                ? "bg-[#FEF3C7] text-[#92400E] dark:bg-[#78350F]/40 dark:text-[#FDE68A]"
                : "bg-[var(--mint-100)] text-[#1E6B43]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                saveBadgeState === "unsaved" ? "bg-[#D97706]" : "bg-[#1E6B43]"
              }`}
              aria-hidden="true"
            />
            {saveBadgeState === "saving"
              ? "Menyimpan..."
              : saveBadgeState === "unsaved"
                ? "Perubahan belum disimpan"
                : "Tersimpan lokal (Mode Demo)"}
          </span>
          <span className="text-[11px] text-muted">
            {activeId === "new"
              ? "#EDU-BARU"
              : items.find((i) => i.id === activeId)?.code ?? "#EDU-2024-089"}
          </span>
        </div>
      </div>

      <div className="admin-thin-scroll flex-1 overflow-y-auto p-4 space-y-3.5">
        {/* Cover Upload */}
        <div className="flex items-center justify-between gap-3 rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] p-2.5">
          <div className="flex items-center gap-3 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={draftCover}
              alt="Sampul konten"
              className="h-12 w-16 shrink-0 rounded-lg object-cover border border-[var(--border)]"
            />
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-ink truncate">
                Foto Sampul Konten
              </p>
              <p className="text-[11px] text-muted truncate">
                JPG/PNG disarankan 16:9
              </p>
            </div>
          </div>
          <input
            ref={coverInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const r = new FileReader();
              r.onload = () => {
                setDraftCover(String(r.result ?? ""));
                markSaving();
              };
              r.readAsDataURL(f);
            }}
          />
          <GlassButton
            variant="outline"
            onClick={() => coverInputRef.current?.click()}
            className="h-[30px] px-3 text-[11px] text-[#1E6B43] shrink-0 whitespace-nowrap"
          >
            <Upload className="h-3 w-3" aria-hidden="true" />
            Ganti
          </GlassButton>
        </div>

        {/* Category & Audience */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="edu-cat"
              className="block text-[11px] font-semibold text-ink mb-1"
            >
              Kategori
            </label>
            <GlassSelect
              id="edu-cat"
              ariaLabel="Kategori konten"
              value={draftCategory}
              onChange={(val) => {
                setDraftCategory(val as EducationType);
                markSaving();
              }}
              options={[
                { value: "Artikel", label: "Artikel" },
                { value: "Infografis", label: "Infografis" },
                { value: "Tabel Umur Simpan", label: "Tabel Umur Simpan" },
                { value: "Panduan", label: "Panduan" },
                { value: "Video", label: "Video" },
              ]}
            />
          </div>
          <div>
            <label
              htmlFor="edu-audience"
              className="block text-[11px] font-semibold text-ink mb-1"
            >
              Target Audiens
            </label>
            <GlassSelect
              id="edu-audience"
              ariaLabel="Target audiens"
              value={draftAudience}
              onChange={(val) => {
                setDraftAudience(val as EducationContentItem["audience"]);
                markSaving();
              }}
              options={[
                { value: "Semua Segmen", label: "Semua Segmen" },
                { value: "Rumah Tangga", label: "Rumah Tangga" },
                { value: "UMKM Kuliner", label: "UMKM Kuliner" },
                { value: "Relawan Dapur", label: "Relawan Dapur" },
              ]}
            />
          </div>
        </div>

        {/* Status Alur Kerja & Penjadwalan WIB */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="edu-status"
              className="block text-[11px] font-semibold text-ink mb-1"
            >
              Status Publikasi
            </label>
            <GlassSelect
              id="edu-status"
              ariaLabel="Status publikasi"
              value={draftStatus}
              onChange={(val) => {
                setDraftStatus(val as EducationStatus);
                markSaving();
              }}
              options={[
                { value: "draft", label: "Draf" },
                { value: "pending_review", label: "Menunggu Tinjauan" },
                { value: "scheduled", label: "Dijadwalkan (WIB)" },
                { value: "published", label: "Terbit" },
                { value: "archived", label: "Diarsipkan" },
              ]}
            />
          </div>
          {draftStatus === "scheduled" ? (
            <div>
              <label
                htmlFor="edu-schedule-wib"
                className="block text-[11px] font-semibold text-ink mb-1"
              >
                Jadwal Tayang (WIB)
              </label>
              <div className="relative">
                <CalendarClock
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="edu-schedule-wib"
                  type="datetime-local"
                  value={draftScheduledAtWib}
                  onChange={(e) => {
                    setDraftScheduledAtWib(e.target.value);
                    markSaving();
                  }}
                  className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] pl-8 pr-2.5 text-[12px] text-ink"
                />
              </div>
            </div>
          ) : null}
        </div>

        {/* Title */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="edu-title"
              className="text-[11px] font-semibold text-ink"
            >
              Judul Konten
            </label>
            <span className="text-[10px] text-muted tabular-nums">
              {draftTitle.length}/110
            </span>
          </div>
          <input
            id="edu-title"
            type="text"
            maxLength={110}
            value={draftTitle}
            onChange={(e) => {
              setDraftTitle(e.target.value);
              markSaving();
            }}
            placeholder="Masukkan judul konten edukasi..."
            className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-ink"
          />
        </div>

        {/* Tag Chips */}
        <div>
          <label
            htmlFor="edu-tags"
            className="block text-[11px] font-semibold text-ink mb-1"
          >
            Topik / Tag (tekan Enter untuk menambah)
          </label>
          <div className="flex flex-wrap items-center gap-1.5 rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] p-1.5">
            {draftTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex h-[24px] items-center gap-1 rounded-full bg-[var(--mint-100)] px-2.5 text-[11px] font-semibold text-[#1E6B43]"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => {
                    setDraftTags((t) => t.filter((x) => x !== tag));
                    markSaving();
                  }}
                  aria-label={`Hapus tag ${tag}`}
                  className="hover:text-[#14532D] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            <input
              id="edu-tags"
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && tagInput.trim()) {
                  e.preventDefault();
                  const next = tagInput.trim();
                  if (!draftTags.includes(next)) {
                    setDraftTags((t) => [...t, next]);
                    markSaving();
                  }
                  setTagInput("");
                }
              }}
              placeholder="Tambah tag..."
              className="h-[26px] min-w-[90px] flex-1 bg-transparent px-1.5 text-[12px] text-ink focus:outline-none"
            />
          </div>
        </div>

        {/* Bagian Khusus Video Edukasi */}
        {draftCategory === "Video" ? (
          <VideoEditorSection
            value={draftVideo}
            title={draftTitle}
            ingredientOptions={ingredientOptions}
            onChange={(nextVideo) => {
              setDraftVideo(nextVideo);
              markSaving();
            }}
            onThumbnailCaptured={(dataUrl) => {
              setDraftCover(dataUrl);
              markSaving();
            }}
          />
        ) : null}

        {/* Lightweight Rich Text Editor */}
        <div className="rounded-[12px] border border-[var(--border)] overflow-hidden bg-bg-inner">
          <div className="flex flex-wrap items-center gap-1 border-b border-[var(--border)] bg-[var(--bg-soft)] p-1.5">
            <div className="w-[116px] shrink-0">
              <GlassSelect
                ariaLabel="Gaya paragraf"
                value={paragraphFormat}
                onChange={(val) => {
                  setParagraphFormat(val);
                  execFormat("formatBlock", val);
                }}
                options={[
                  { value: "P", label: "Paragraf" },
                  { value: "H2", label: "Judul 2 (H2)" },
                  { value: "H3", label: "Judul 3 (H3)" },
                ]}
                className="h-[28px] text-[11px]"
              />
            </div>
            {[
              { icon: Bold, cmd: "bold", label: "Tebal" },
              { icon: Italic, cmd: "italic", label: "Miring" },
              { icon: Underline, cmd: "underline", label: "Garis bawah" },
              { icon: Strikethrough, cmd: "strikeThrough", label: "Coret" },
              { icon: List, cmd: "insertUnorderedList", label: "Daftar poin" },
              {
                icon: ListOrdered,
                cmd: "insertOrderedList",
                label: "Daftar angka",
              },
              { icon: Quote, cmd: "formatBlock", val: "BLOCKQUOTE", label: "Kutipan" },
            ].map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() => execFormat(btn.cmd, btn.val)}
                  aria-label={btn.label}
                  title={btn.label}
                  className="flex h-[28px] w-[28px] items-center justify-center rounded-md text-ink hover:bg-[var(--mint-100)] hover:text-[#1E6B43] cursor-pointer"
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
            <button
              type="button"
              onClick={insertSanitationBox}
              className="ml-auto inline-flex h-[28px] items-center gap-1 rounded-full bg-[var(--mint-100)] px-2.5 text-[11px] font-semibold text-[#1E6B43] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <ShieldPlus className="h-3 w-3" aria-hidden="true" />
              Box Sanitasi
            </button>
          </div>

          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={(e) => {
              setDraftHtml(e.currentTarget.innerHTML);
              markSaving();
            }}
            aria-label="Isi konten edukasi"
            className="min-h-[150px] max-h-[240px] overflow-y-auto p-3 text-[13px] leading-relaxed text-ink focus:outline-none"
          />
        </div>

        {/* Reading Time & Audience Strip */}
        <div className="flex items-center justify-between rounded-[10px] bg-[var(--bg-soft)] px-3 py-2 text-[11px] text-muted">
          <span>
            Estimasi Waktu Baca:{" "}
            <strong className="text-ink">{readingMinutes} Menit</strong>
          </span>
          <span>
            Segmen: <strong className="text-ink">{draftAudience}</strong>
          </span>
        </div>

        {/* Riwayat Perubahan Status */}
        {draftHistory.length > 0 ? (
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-2.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
              <History className="h-3.5 w-3.5 text-[#1E6B43]" aria-hidden="true" />
              <span>Riwayat Perubahan Status</span>
            </div>
            <ul className="space-y-1">
              {draftHistory.slice(-4).reverse().map((entry, idx) => (
                <li
                  key={`${entry.changedAt}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted"
                >
                  <span>
                    <strong className="text-ink">
                      {EDUCATION_STATUS_LABELS[entry.status]}
                    </strong>{" "}
                    &bull; {entry.changedBy}
                    {entry.note ? ` (${entry.note})` : ""}
                  </span>
                  <span className="tabular-nums">{entry.changedAt}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {/* Sticky Footer */}
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border)] bg-bg-inner px-4 py-3">
        <GlassButton
          variant="outline"
          onClick={() => {
            if (isDirty) {
              setPendingSelectItem(null);
              setDiscardConfirmOpen(true);
            } else {
              setMobileEditorOpen(false);
            }
          }}
          className="h-[34px] px-3 text-[12px] whitespace-nowrap"
        >
          Batal
        </GlassButton>
        <GlassButton
          variant="outline"
          onClick={() => handleSave()}
          className="h-[34px] px-3 text-[12px] whitespace-nowrap"
        >
          Simpan ({EDUCATION_STATUS_LABELS[draftStatus]})
        </GlassButton>
        <GlassButton
          variant="primary"
          onClick={() => handleSave("published")}
          className="h-[34px] px-3.5 text-[12px] whitespace-nowrap"
        >
          Terbitkan Konten
        </GlassButton>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Konten Edukasi › Manajemen Konten"
        sdgBadge="SDG 12.3: Literasi Pencegahan Food Waste"
        title="Manajemen Konten Edukasi"
        description="Kelola artikel, infografis, tabel umur simpan, dan panduan praktik terbaik untuk menekan limbah pangan rumah tangga dan UMKM."
        rightSlot={
          <>
            <div className="flex items-center gap-3 rounded-[12px] bg-[var(--bg-card)] border border-[var(--border)] px-3 py-1.5 text-[12px]">
              <span className="font-semibold text-ink whitespace-nowrap">
                {totalCount} Konten Aktif
              </span>
              <span className="h-3.5 w-px bg-[var(--border)]" />
              <span className="inline-flex items-center gap-1 font-semibold text-[#1E6B43] whitespace-nowrap">
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                12.5k Pembaca Bulan Ini
              </span>
            </div>

            <GlassButton
              variant="primary"
              onClick={() => {
                if (isDirty) {
                  setPendingSelectItem(null);
                  setDiscardConfirmOpen(true);
                } else {
                  resetForNewContent();
                }
              }}
              className="admin-lift h-[36px] px-4 text-[13px] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Buat Konten Baru</span>
            </GlassButton>
          </>
        }
      />

      <div
        className="admin-enter grid grid-cols-1 lg:grid-cols-[minmax(0,1.38fr)_minmax(340px,1fr)] gap-4 items-start"
        style={{ "--enter-index": 1 } as React.CSSProperties}
      >
        {/* Left: Search, Unified Filter Bar & List */}
        <div className="space-y-3 min-w-0">
          <div className="rounded-[16px] bg-[var(--bg-card)] border border-[var(--border)] p-3.5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Cari judul, topik, atau penulis..."
                  aria-label="Cari judul, topik, atau penulis edukasi"
                  className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] pl-9 pr-3 text-[13px] text-ink"
                />
              </div>

              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
                <div className="sm:w-[168px]">
                  <GlassSelect
                    ariaLabel="Filter tipe konten"
                    value={typeFilter}
                    onChange={(val) => {
                      setTypeFilter(val as "all" | EducationType);
                      setCurrentPage(1);
                    }}
                    options={[
                      { value: "all", label: `Semua Tipe (${totalCount})` },
                      { value: "Artikel", label: "Artikel" },
                      { value: "Panduan", label: "Panduan" },
                      { value: "Infografis", label: "Infografis" },
                      { value: "Tabel Umur Simpan", label: "Tabel Umur Simpan" },
                      { value: "Video", label: "Video" },
                    ]}
                  />
                </div>

                <div className="sm:w-[172px]">
                  <GlassSelect
                    ariaLabel="Filter status konten"
                    value={statusFilter}
                    onChange={(val) => {
                      setStatusFilter(val as "all" | EducationStatus);
                      setCurrentPage(1);
                    }}
                    options={[
                      { value: "all", label: "Semua Status" },
                      { value: "published", label: `Terbit (${publishedCount})` },
                      { value: "scheduled", label: "Dijadwalkan" },
                      { value: "pending_review", label: "Menunggu Tinjauan" },
                      { value: "draft", label: `Draf (${draftCount})` },
                      { value: "archived", label: "Diarsipkan" },
                    ]}
                  />
                </div>
              </div>
            </div>
          </div>

          <ul className="space-y-2.5">
            {pagedItems.map((item) => {
              const isActive = activeId === item.id;
              return (
                <li
                  key={item.id}
                  className={`${
                    item.isHighlighted ? "animate-row-highlight" : ""
                  } rounded-[14px] bg-[var(--bg-card)] border transition-all ${
                    isActive
                      ? "border-[#1E6B43] border-l-4 border-l-[#1E6B43]"
                      : "border-[var(--border)]"
                  } p-3 flex flex-col sm:flex-row gap-3`}
                >
                  {/* Thumbnail 120x88 */}
                  <div className="relative h-[88px] w-full sm:w-[120px] shrink-0 overflow-hidden rounded-[12px] bg-[var(--bg-soft)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.coverUrl}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                    {item.type === "Video" ? (
                      <span
                        className="absolute inset-0 flex items-center justify-center bg-black/25 text-white"
                        aria-hidden="true"
                      >
                        <Play className="h-6 w-6 fill-white/90" />
                      </span>
                    ) : null}
                  </div>

                  <div className="min-w-0 flex-1 flex flex-col justify-between gap-1.5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex h-[20px] items-center rounded-full px-2 text-[10px] font-semibold whitespace-nowrap ${
                            TYPE_BADGE_STYLE[item.type]
                          }`}
                        >
                          {item.type}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted whitespace-nowrap">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              STATUS_DOT_STYLE[item.status]
                            }`}
                          />
                          {EDUCATION_STATUS_LABELS[item.status]} &bull;{" "}
                          {item.dateLabel}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (isDirty && item.id !== activeId) {
                            setPendingSelectItem(item);
                            setDiscardConfirmOpen(true);
                            return;
                          }
                          loadIntoEditor(item);
                          if (window.innerWidth < 1024) {
                            setMobileEditorOpen(true);
                          }
                        }}
                        className="mt-1 w-full text-left text-[14px] font-semibold text-ink hover:text-[#1E6B43] line-clamp-2 cursor-pointer"
                      >
                        {item.title}
                      </button>
                      <p className="mt-0.5 text-[12px] text-muted truncate">
                        {item.summary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-2)]">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--mint-100)] text-[9px] font-bold text-[#1E6B43]">
                          {item.authorInitials}
                        </span>
                        {item.authorName}
                      </span>

                      <div className="flex items-center gap-1">
                        <GlassButton
                          variant={isActive ? "primary" : "icon"}
                          onClick={() => {
                            loadIntoEditor(item);
                            if (window.innerWidth < 1024) {
                              setMobileEditorOpen(true);
                            }
                          }}
                          aria-label={`Edit ${item.title}`}
                          className="h-[30px] w-[30px]"
                        >
                          <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                        </GlassButton>
                        <GlassButton
                          variant="icon"
                          onClick={() => setPreviewItem(item)}
                          aria-label={`Pratinjau ${item.title}`}
                          className="h-[30px] w-[30px]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </GlassButton>
                        <GlassButton
                          variant="icon"
                          onClick={(e) => {
                            setMenuTarget(item);
                            setMenuAnchor(
                              e.currentTarget.getBoundingClientRect()
                            );
                          }}
                          aria-label={`Menu opsi ${item.title}`}
                          className="h-[30px] w-[30px]"
                        >
                          <MoreVertical
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </GlassButton>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Pagination */}
          <div className="flex items-center justify-between text-[12px] text-muted pt-1">
            <p>
              Menampilkan 1&ndash;{pagedItems.length} dari {totalCount} konten
            </p>
            <div className="flex items-center gap-1.5">
              <GlassButton
                variant="outline"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="h-[30px] px-2.5"
                aria-label="Halaman sebelumnya"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </GlassButton>
              <GlassButton
                variant="outline"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="h-[30px] px-2.5"
                aria-label="Halaman selanjutnya"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </GlassButton>
            </div>
          </div>
        </div>

        {/* Right: Sticky Editor (Desktop) */}
        <aside className="hidden lg:block sticky top-[68px] h-[calc(100dvh-84px)] rounded-[18px] bg-[var(--bg-card)] border border-[var(--border)] overflow-hidden">
          {renderEditorPanel()}
        </aside>
      </div>

      {/* Mobile Editor Modal */}
      <GlassModal
        isOpen={mobileEditorOpen}
        onClose={() => setMobileEditorOpen(false)}
        maxWidthClass="max-w-lg"
        title="Editor Konten Edukasi"
      >
        {renderEditorPanel()}
      </GlassModal>

      {/* Preview Modal */}
      <GlassModal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        maxWidthClass="max-w-lg"
        title={previewItem?.title ?? ""}
        description={`${previewItem?.type ?? ""} • Oleh ${previewItem?.authorName ?? ""}`}
      >
        {previewItem ? (
          <div>
            {previewItem.type === "Video" ? (
              <VideoModalPreview item={previewItem} />
            ) : null}
            <div
              className="prose prose-sm max-w-none text-[13px] text-ink space-y-2"
              dangerouslySetInnerHTML={{
                __html: sanitizeEditorHtml(previewItem.contentHtml),
              }}
            />
          </div>
        ) : null}
      </GlassModal>

      {/* Three-dot Popover */}
      <GlassPopover
        isOpen={Boolean(menuTarget)}
        onClose={() => setMenuTarget(null)}
        anchorRect={menuAnchor}
        align="right"
        widthClass="w-48"
      >
        {menuTarget ? (
          <div className="space-y-1 text-[12px]">
            <button
              type="button"
              onClick={() => {
                const copy: EducationContentItem = {
                  ...menuTarget,
                  id: `edu-${Date.now()}`,
                  title: `${menuTarget.title} (Salinan)`,
                  status: "draft",
                  isHighlighted: true,
                };
                persistItems([copy, ...items]);
                addAuditLog("Menduplikasi konten", copy.title, "system");
                setMenuTarget(null);
                showToast({ message: "Konten diduplikasi sebagai draf." });
              }}
              className="flex w-full h-[32px] items-center gap-2 rounded-lg px-2.5 text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5 text-muted" />
              Duplikat
            </button>
            <button
              type="button"
              onClick={() => {
                const nextList = items.map((i) =>
                  i.id === menuTarget.id ? { ...i, status: "draft" as const } : i
                );
                persistItems(nextList);
                addAuditLog(
                  "Mengubah status menjadi Draf",
                  menuTarget.title,
                  "system"
                );
                setMenuTarget(null);
                showToast({ message: "Status diubah menjadi Draf." });
              }}
              className="flex w-full h-[32px] items-center gap-2 rounded-lg px-2.5 text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
            >
              Jadikan Draf
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteTarget(menuTarget);
                setMenuTarget(null);
              }}
              className="flex w-full h-[32px] items-center gap-2 rounded-lg px-2.5 font-semibold text-[#D92D20] hover:bg-[#FEE4E2]/60 cursor-pointer"
            >
              Hapus
            </button>
          </div>
        ) : null}
      </GlassPopover>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const removed = deleteTarget;
          persistItems(items.filter((i) => i.id !== removed.id));
          addAuditLog("Menghapus konten edukasi", removed.title, "system");
          setDeleteTarget(null);
          showToast({
            message: `"${removed.title}" dihapus.`,
            tone: "warning",
            actionLabel: "Urungkan",
            onAction: () => persistItems([removed, ...items]),
          });
        }}
        title="Hapus Konten Edukasi?"
        description={`Konten "${deleteTarget?.title ?? ""}" akan dihapus dari daftar.`}
        confirmLabel="Hapus"
        variant="danger"
      />

      <ConfirmDialog
        isOpen={discardConfirmOpen}
        onCancel={() => {
          setDiscardConfirmOpen(false);
          setPendingSelectItem(null);
        }}
        onConfirm={() => {
          setDiscardConfirmOpen(false);
          if (pendingSelectItem) {
            loadIntoEditor(pendingSelectItem);
            setPendingSelectItem(null);
            if (window.innerWidth < 1024) {
              setMobileEditorOpen(true);
            }
          } else {
            resetForNewContent();
          }
        }}
        title="Buang perubahan di editor?"
        description="Perubahan konten saat ini belum disimpan."
        confirmLabel="Buang Perubahan"
        variant="danger"
      />
    </div>
  );
}
