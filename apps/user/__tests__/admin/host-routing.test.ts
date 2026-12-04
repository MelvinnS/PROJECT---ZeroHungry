import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import {
  isAdminSubdomainHost,
  normalizeHostname,
} from "@/lib/admin/host-routing";
import { buildAuthCallbackUrl } from "@/lib/auth-client";
import { proxy } from "@/proxy";

test("normalizeHostname menormalisasi huruf besar, port, dan daftar x-forwarded-host", () => {
  assert.equal(normalizeHostname("Admin.Example.test:443"), "admin.example.test");
  assert.equal(
    normalizeHostname("admin.example.test, proxy.internal"),
    "admin.example.test"
  );
  assert.equal(normalizeHostname("localhost:3000"), "localhost");
  assert.equal(normalizeHostname(""), "");
});

test("isAdminSubdomainHost hanya mencocokkan subdomain admin", () => {
  assert.equal(isAdminSubdomainHost("admin.example.test"), true);
  assert.equal(isAdminSubdomainHost("admin.localhost:3000"), true);
  assert.equal(
    isAdminSubdomainHost("panel.example.test", "panel.example.test"),
    true
  );

  assert.equal(isAdminSubdomainHost("example.test"), false);
  assert.equal(isAdminSubdomainHost("www.example.test"), false);
  assert.equal(isAdminSubdomainHost("sirkula-gamma.vercel.app"), false);
  assert.equal(isAdminSubdomainHost("localhost:3000"), false);
});

test("proxy mengalihkan '/' pada admin.example.test ke '/admin/masuk' di origin yang sama", async () => {
  const req = new NextRequest("https://admin.example.test/", {
    headers: { host: "admin.example.test" },
  });
  const res = await proxy(req);
  assert.equal(res.status, 307);
  assert.equal(res.headers.get("location"), "https://admin.example.test/admin/masuk");
});

test("proxy membiarkan '/' pada sirkula-gamma.vercel.app tetap normal saat NEXT_PUBLIC_ADMIN_DOMAIN kosong", async () => {
  const prevAdminDomain = process.env.NEXT_PUBLIC_ADMIN_DOMAIN;
  process.env.NEXT_PUBLIC_ADMIN_DOMAIN = "";
  try {
    const gammaReq = new NextRequest("https://sirkula-gamma.vercel.app/", {
      headers: { host: "sirkula-gamma.vercel.app" },
    });
    const gammaRes = await proxy(gammaReq);
    assert.equal(gammaRes.headers.get("location"), null);

    const mainReq = new NextRequest("https://example.test/", {
      headers: { host: "example.test" },
    });
    const mainRes = await proxy(mainReq);
    assert.equal(mainRes.headers.get("location"), null);
  } finally {
    process.env.NEXT_PUBLIC_ADMIN_DOMAIN = prevAdminDomain;
  }
});

test("proxy tetap menjaga rute admin terproteksi di semua host pada produksi", async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  (process.env as Record<string, string | undefined>).NODE_ENV = "production";
  try {
    const adminHostProtected = new NextRequest(
      "https://admin.example.test/dashboard/admin/resep",
      { headers: { host: "admin.example.test" } }
    );
    const res1 = await proxy(adminHostProtected);
    assert.equal(res1.status, 307);
    assert.equal(
      res1.headers.get("location"),
      "https://admin.example.test/admin/masuk?next=%2Fdashboard%2Fadmin%2Fresep"
    );

    const userHostProtected = new NextRequest(
      "https://sirkula-gamma.vercel.app/dashboard/admin/resep",
      { headers: { host: "sirkula-gamma.vercel.app" } }
    );
    const res2 = await proxy(userHostProtected);
    assert.equal(res2.status, 307);
    assert.equal(
      res2.headers.get("location"),
      "https://sirkula-gamma.vercel.app/admin/masuk?next=%2Fdashboard%2Fadmin%2Fresep"
    );
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
  }
});

test("buildAuthCallbackUrl memakai origin dinamis dan mencegah open redirect", () => {
  assert.equal(
    buildAuthCallbackUrl("https://sirkula-gamma.vercel.app", "/dashboard/resep"),
    "https://sirkula-gamma.vercel.app/auth/callback?next=%2Fdashboard%2Fresep"
  );
  assert.equal(
    buildAuthCallbackUrl("https://sirkula-gamma.vercel.app", "https://evil.example"),
    "https://sirkula-gamma.vercel.app/auth/callback?next=%2Fdashboard"
  );
});
