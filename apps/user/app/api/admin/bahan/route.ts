import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { IngredientInputSchema } from "@/lib/admin/bahan-schema";
import {
  createBahan,
  deleteBahan,
  listBahanAndCategories,
  updateBahan,
} from "@/server/services/bahan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UuidSchema = z.string().uuid("ID bahan tidak valid.");

export async function GET() {
  const res = await listBahanAndCategories();
  if (res.tableMissing) {
    return NextResponse.json(
      { ok: false, tableMissing: true, error: res.error },
      { status: 503 }
    );
  }
  if (res.error) {
    return NextResponse.json(
      { ok: false, error: res.error },
      { status: res.error === "Silakan masuk terlebih dahulu." ? 401 : res.error === "Halaman ini khusus Admin." ? 403 : 500 }
    );
  }
  return NextResponse.json(
    { ok: true, ingredients: res.ingredients, categories: res.categories },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format JSON tidak valid.", kode: "json_tidak_valid" },
      { status: 400 }
    );
  }

  const parsed = IngredientInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Data bahan tidak valid.",
        kode: "validasi",
        detail: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { data, err } = await createBahan(parsed.data);
  if (err) {
    return NextResponse.json(
      { ok: false, error: err.error, kode: err.kode, tableMissing: err.tableMissing },
      { status: err.status }
    );
  }

  return NextResponse.json({ ok: true, data }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format JSON tidak valid.", kode: "json_tidak_valid" },
      { status: 400 }
    );
  }

  const bodyObj = (rawBody ?? {}) as Record<string, unknown>;
  const idParsed = UuidSchema.safeParse(bodyObj.id);
  if (!idParsed.success) {
    return NextResponse.json(
      { ok: false, error: "ID bahan tidak valid.", kode: "validasi" },
      { status: 400 }
    );
  }

  const parsed = IngredientInputSchema.safeParse(bodyObj);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Data bahan tidak valid.",
        kode: "validasi",
        detail: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { data, err } = await updateBahan(idParsed.data, parsed.data);
  if (err) {
    return NextResponse.json(
      { ok: false, error: err.error, kode: err.kode, tableMissing: err.tableMissing },
      { status: err.status }
    );
  }

  return NextResponse.json({ ok: true, data }, { status: 200 });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  const idParsed = UuidSchema.safeParse(id);
  if (!idParsed.success) {
    return NextResponse.json(
      { ok: false, error: "ID bahan tidak valid.", kode: "validasi" },
      { status: 400 }
    );
  }

  const { ok, err } = await deleteBahan(idParsed.data);
  if (err || !ok) {
    return NextResponse.json(
      {
        ok: false,
        error: err?.error ?? "Gagal menghapus bahan.",
        kode: err?.kode ?? "db_error",
      },
      { status: err?.status ?? 500 }
    );
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
