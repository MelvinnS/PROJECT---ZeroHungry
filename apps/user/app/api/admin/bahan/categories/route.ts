import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { IngredientCategoryInputSchema } from "@/lib/admin/bahan-schema";
import {
  createIngredientCategory,
  deleteIngredientCategory,
} from "@/server/services/bahan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CategoryIdSchema = z.string().trim().min(1).max(80);

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format JSON tidak valid." },
      { status: 400 }
    );
  }

  const parsed = IngredientCategoryInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Data kategori tidak valid.",
        detail: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { data, err } = await createIngredientCategory(parsed.data);
  if (err) {
    return NextResponse.json(
      { ok: false, error: err.error, kode: err.kode },
      { status: err.status }
    );
  }

  return NextResponse.json({ ok: true, data }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  const parsed = CategoryIdSchema.safeParse(id);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "ID kategori tidak valid." },
      { status: 400 }
    );
  }

  const { ok, err } = await deleteIngredientCategory(parsed.data);
  if (err || !ok) {
    return NextResponse.json(
      { ok: false, error: err?.error ?? "Gagal menghapus kategori." },
      { status: err?.status ?? 500 }
    );
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
