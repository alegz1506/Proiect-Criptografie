import type { Session, User } from "@supabase/supabase-js";
import type { CryptoSupabaseClient } from "./client";
import type { ProfileRow } from "./database.types";

/** Cont cu email + parolă. */
export function createAuthService(supabase: CryptoSupabaseClient) {
  async function requireUser(): Promise<User> {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw new Error("Utilizatorul nu este autentificat.");
    return data.user;
  }

  return {
    async signUp(email: string, password: string, username?: string) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: username ? { username } : undefined },
      });
      if (error) throw error;
      return data;
    },

    async signIn(email: string, password: string) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      return data;
    },

    async signOut(): Promise<void> {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    },

    async resetPassword(email: string, redirectTo?: string): Promise<void> {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
      });
      if (error) throw error;
    },

    async updatePassword(newPassword: string): Promise<void> {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
    },

    async getSession(): Promise<Session | null> {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      return data.session;
    },

    /** Abonare la schimbările de sesiune; returnează funcția de dezabonare. */
    onAuthChange(callback: (session: Session | null) => void): () => void {
      const { data } = supabase.auth.onAuthStateChange((_event, session) =>
        callback(session),
      );
      return () => data.subscription.unsubscribe();
    },

    requireUser,

    async getProfile(): Promise<ProfileRow> {
      const user = await requireUser();
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (error) throw error;
      return data;
    },

    async updateUsername(username: string): Promise<ProfileRow> {
      const user = await requireUser();
      const { data, error } = await supabase
        .from("profiles")
        .update({ username })
        .eq("id", user.id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
