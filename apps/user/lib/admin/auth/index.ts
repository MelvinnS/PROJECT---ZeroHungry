"use client";

import { selectDataAdapter } from "@/lib/admin/data";
import { demoAuthAdapter, isStepUpValid } from "@/lib/admin/auth/demo-adapter";
import { supabaseAuthAdapter } from "@/lib/admin/auth/supabase-adapter";
import type { AuthAdapter } from "@/lib/admin/auth/types";

export const authAdapter: AuthAdapter =
  process.env.NODE_ENV === "production"
    ? supabaseAuthAdapter
    : selectDataAdapter({
        demo: demoAuthAdapter,
        supabase: supabaseAuthAdapter,
      });

export { isStepUpValid };
export type * from "@/lib/admin/auth/types";
