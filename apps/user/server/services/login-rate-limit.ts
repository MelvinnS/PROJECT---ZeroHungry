import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { extractClientIp } from "@/server/services/admin-invites";

export type LoginRateLimitScope = "admin" | "user";

export function hashEmailForRateLimit(email: string): string {
  const normalized = email.trim().toLowerCase();
  return createHash("sha256")
    .update(`sirkula-login-email:${normalized}`, "utf8")
    .digest("hex");
}

export function hashIpForRateLimit(ip: string): string {
  const clean = ip.trim();
  if (!clean || clean === "unknown") return "unknown";
  return createHash("sha256")
    .update(`sirkula-login-ip:${clean}`, "utf8")
    .digest("hex");
}

export async function checkPersistentLoginRateLimit(
  supabase: SupabaseClient,
  scope: LoginRateLimitScope,
  email: string,
  headers: Headers
): Promise<{ blocked: boolean; emailHash: string; ipHash: string }> {
  const emailHash = hashEmailForRateLimit(email);
  const ipHash = hashIpForRateLimit(extractClientIp(headers));

  try {
    const { data, error } = await supabase.rpc("check_login_rate_limit", {
      p_scope: scope,
      p_email_hash: emailHash,
      p_ip_hash: ipHash,
    });
    if (error) {
      console.error("[login-rate-limit check]", error.code, error.message);
      return { blocked: false, emailHash, ipHash };
    }
    const result = data as { blocked?: boolean } | null;
    return {
      blocked: Boolean(result?.blocked),
      emailHash,
      ipHash,
    };
  } catch (err) {
    console.error("[login-rate-limit check unexpected]", err);
    return { blocked: false, emailHash, ipHash };
  }
}

export async function recordPersistentLoginAttempt(
  supabase: SupabaseClient,
  scope: LoginRateLimitScope,
  emailHash: string,
  ipHash: string,
  berhasil: boolean
): Promise<void> {
  try {
    const { error } = await supabase.rpc("record_login_attempt", {
      p_scope: scope,
      p_email_hash: emailHash,
      p_ip_hash: ipHash,
      p_berhasil: berhasil,
    });
    if (error) {
      console.error("[login-rate-limit record]", error.code, error.message);
    }
  } catch (err) {
    console.error("[login-rate-limit record unexpected]", err);
  }
}
