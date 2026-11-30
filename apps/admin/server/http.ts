import "server-only";

import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { AdminAuthError } from "@/server/auth/guard";

export interface ApiSuccessBody<T> {
  ok: true;
  data: T;
}

export interface ApiErrorBody {
  ok: false;
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
}

export type ApiResponseBody<T> = ApiSuccessBody<T> | ApiErrorBody;

export class ApiValidationError extends Error {
  readonly fields: Record<string, string>;

  constructor(message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = "ApiValidationError";
    this.fields = fields;
  }
}

export function apiOk<T>(data: T, status = 200): NextResponse<ApiSuccessBody<T>> {
  return NextResponse.json({ ok: true, data }, { status });
}

export function apiError(
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string>
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    {
      ok: false,
      error: fields && Object.keys(fields).length > 0 ? { code, message, fields } : { code, message },
    },
    { status }
  );
}

export function formatZodErrorToFields(err: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

/**
 * Membaca dan memvalidasi body JSON request memakai skema Zod.
 * Mengembalikan ApiValidationError (400) dengan pesan Bahasa Indonesia yang aman.
 */
export async function parseJsonBody<T>(
  request: Request,
  schema: ZodType<T>
): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiValidationError("Format data permintaan tidak valid (JSON rusak).");
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiValidationError(
      "Data yang dikirim belum valid. Periksa kembali isian formulir.",
      formatZodErrorToFields(parsed.error)
    );
  }
  return parsed.data;
}

/**
 * Mengubah galat apa pun menjadi respons HTTP standar `{ ok: false, error }`
 * dalam Bahasa Indonesia tanpa membocorkan stack trace atau detail internal.
 */
export function normalizeRouteError(err: unknown): NextResponse<ApiErrorBody> {
  if (err instanceof AdminAuthError) {
    return apiError(err.status, err.code, err.message);
  }
  if (err instanceof ApiValidationError) {
    return apiError(400, "VALIDATION_ERROR", err.message, err.fields);
  }
  if (err instanceof ZodError) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      "Data yang dikirim belum valid. Periksa kembali isian formulir.",
      formatZodErrorToFields(err)
    );
  }
  return apiError(
    500,
    "INTERNAL_ERROR",
    "Terjadi gangguan pada server. Silakan coba beberapa saat lagi."
  );
}

/**
 * Pembungkus standar untuk semua Route Handler admin di `apps/admin`.
 */
export function withAdminHandler<TContext = unknown>(
  handler: (
    request: Request,
    context: TContext
  ) => Promise<NextResponse> | NextResponse
) {
  return async (request: Request, context: TContext): Promise<NextResponse> => {
    try {
      return await handler(request, context);
    } catch (err) {
      return normalizeRouteError(err);
    }
  };
}
