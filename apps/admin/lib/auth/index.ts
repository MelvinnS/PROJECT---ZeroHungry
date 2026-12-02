"use client";

import { selectDataAdapter } from "@/lib/data";
import { demoAuthAdapter, isStepUpValid } from "@/lib/auth/demo-adapter";
import { supabaseAuthAdapter } from "@/lib/auth/supabase-adapter";
import type { AuthAdapter } from "@/lib/auth/types";

export const authAdapter: AuthAdapter = selectDataAdapter({
  demo: demoAuthAdapter,
  supabase: supabaseAuthAdapter,
});

export { isStepUpValid };
export type * from "@/lib/auth/types";
