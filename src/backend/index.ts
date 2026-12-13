export * from "./algorithms";
export * from "./database.types";
export * from "./client";
export * from "./auth";
export * from "./progress";

import { getSupabaseClient } from "./client";
import { createAuthService } from "./auth";
import { createProgressService } from "./progress";

/** Fațadă pentru frontend: `const { auth, progress } = getBackend();` */
export function getBackend() {
  const supabase = getSupabaseClient();
  return {
    supabase,
    auth: createAuthService(supabase),
    progress: createProgressService(supabase),
  };
}
