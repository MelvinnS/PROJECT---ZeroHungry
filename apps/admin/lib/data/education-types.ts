export type EducationContentType =
  | "Artikel"
  | "Panduan"
  | "Infografis"
  | "Tabel Umur Simpan"
  | "Video";

export type EducationStatus =
  | "draft"
  | "pending_review"
  | "scheduled"
  | "published"
  | "archived";

export type VideoSourceType = "upload" | "embed";

export type EducationAudience =
  | "Umum"
  | "Relawan"
  | "Mitra Usaha"
  | "Keluarga";

export interface VideoMetadataContract {
  sourceType: VideoSourceType;
  /** ID Blob di IndexedDB (mode demo) atau path Storage Supabase */
  mediaId?: string;
  fileName?: string;
  fileSizeBytes?: number;
  mimeType?: string;
  /** URL YouTube / Vimeo asli */
  externalUrl?: string;
  /** URL sematan privasi (youtube-nocookie.com / player.vimeo.com?dnt=1) */
  embedUrl?: string;
  durationSeconds?: number;
  thumbnailUrl?: string;
  vttSubtitleText?: string;
  vttFileName?: string;
  language: "id" | "en";
  transcript?: string;
  audience: EducationAudience;
  relatedRecipeTitle?: string;
  relatedIngredientName?: string;
}

export interface EducationStatusHistoryEntry {
  status: EducationStatus;
  changedBy: string;
  changedAt: string;
  note?: string;
}

export interface EducationContractItem {
  id: string;
  title: string;
  slug: string;
  type: EducationContentType;
  category: string;
  tags: string[];
  summary: string;
  bodyHtml: string;
  coverUrl: string;
  status: EducationStatus;
  scheduledAtWib?: string;
  publishedAt?: string;
  updatedAt: string;
  authorName: string;
  video?: VideoMetadataContract;
  history: EducationStatusHistoryEntry[];
}
