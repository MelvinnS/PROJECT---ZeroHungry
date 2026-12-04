import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import {
  GENERIC_INVITE_ERROR,
  INVITE_CODE_ALPHABET,
  INVITE_CODE_DEFAULT_LENGTH,
  INVITE_CODE_MIN_LENGTH,
  computeInviteStatus,
  formatInviteCode,
  isValidInviteCodeFormat,
  normalizeInviteCode,
} from "@/lib/admin/invite-code";
import { proxy } from "@/proxy";

test("normalizeInviteCode dan formatInviteCode konsisten dan bebas karakter non-alfanumerik", () => {
  assert.equal(
    normalizeInviteCode("  abcd-efgh 2345-6789-jklm  "),
    "ABCDEFGH23456789JKLM"
  );
  assert.equal(
    formatInviteCode("abcdefgh23456789jklm"),
    "ABCD-EFGH-2345-6789-JKLM"
  );
});

test("isValidInviteCodeFormat mewajibkan minimal 16 karakter alfanumerik", () => {
  assert.equal(isValidInviteCodeFormat("ABCD-EFGH-2345"), false);
  assert.equal(isValidInviteCodeFormat("ABCD-EFGH-2345-6789"), true);
  assert.equal(isValidInviteCodeFormat("ABCD-EFGH-2345-6789-JKLM"), true);
  assert.equal(isValidInviteCodeFormat("   "), false);
});

test("alfabet kode undangan bebas karakter ambigu dan panjang default >= 16", () => {
  assert.equal(INVITE_CODE_ALPHABET.length, 32);
  assert.ok(!/[01IO]/.test(INVITE_CODE_ALPHABET));
  assert.ok(INVITE_CODE_DEFAULT_LENGTH >= INVITE_CODE_MIN_LENGTH);
  assert.equal(GENERIC_INVITE_ERROR, "Kode tidak valid atau kedaluwarsa");

  // Simulasi generasi acak kuat + hash SHA-256 64 hex chars
  const bytes = randomBytes(INVITE_CODE_DEFAULT_LENGTH);
  let code = "";
  for (let i = 0; i < bytes.length; i += 1) {
    code += INVITE_CODE_ALPHABET[bytes[i] % INVITE_CODE_ALPHABET.length];
  }
  const formatted = formatInviteCode(code);
  const hashFromPlain = createHash("sha256")
    .update(normalizeInviteCode(code), "utf8")
    .digest("hex");
  const hashFromFormatted = createHash("sha256")
    .update(normalizeInviteCode(formatted), "utf8")
    .digest("hex");

  assert.equal(hashFromPlain, hashFromFormatted);
  assert.match(hashFromPlain, /^[0-9a-f]{64}$/);
});

test("computeInviteStatus mengklasifikasikan dicabut, terpakai, kedaluwarsa, dan aktif secara tepat", () => {
  const now = new Date("2026-12-04T12:00:00Z");
  const future = new Date("2026-12-05T12:00:00Z").toISOString();
  const past = new Date("2026-12-03T12:00:00Z").toISOString();

  assert.equal(
    computeInviteStatus({ dicabut: true, dipakai_oleh: null, kedaluwarsa: future }, now),
    "dicabut"
  );
  assert.equal(
    computeInviteStatus({ dicabut: false, dipakai_oleh: "user-1", kedaluwarsa: future }, now),
    "terpakai"
  );
  assert.equal(
    computeInviteStatus({ dicabut: false, dipakai_oleh: null, kedaluwarsa: past }, now),
    "kedaluwarsa"
  );
  assert.equal(
    computeInviteStatus({ dicabut: false, dipakai_oleh: null, kedaluwarsa: future }, now),
    "aktif"
  );
});

test("proxy mengizinkan akses publik ke /admin/daftar tanpa redirect loop di produksi", async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  (process.env as Record<string, string | undefined>).NODE_ENV = "production";
  try {
    const req = new NextRequest("https://sirkula-gamma.vercel.app/admin/daftar");
    const res = await proxy(req);
    assert.equal(res.headers.get("location"), null);

    const protectedReq = new NextRequest(
      "https://sirkula-gamma.vercel.app/dashboard/admin/undangan"
    );
    const protectedRes = await proxy(protectedReq);
    assert.equal(protectedRes.status, 307);
    assert.equal(
      protectedRes.headers.get("location"),
      "https://sirkula-gamma.vercel.app/admin/masuk?next=%2Fdashboard%2Fadmin%2Fundangan"
    );
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
  }
});
