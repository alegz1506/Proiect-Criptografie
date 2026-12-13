import type { AlgorithmId, ModuleId } from "./algorithms";

/** Tipurile tabelelor din migrarea Supabase (scrise manual). */
export type ProfileRow = {
  id: string;
  username: string | null;
  created_at: string;
  updated_at: string;
}

export type AlgorithmProgressRow = {
  user_id: string;
  module: ModuleId;
  algorithm: AlgorithmId;
  current_step: number;
  total_steps: number;
  /** Coloană generată: current_step / total_steps * 100. */
  percentage: number;
  /** Cel mai bun scor obținut (0–100). */
  best_score: number;
  /** De câte ori a parcurs utilizatorul toți pașii. */
  completions: number;
  updated_at: string;
}

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: Pick<ProfileRow, "id"> & Partial<Pick<ProfileRow, "username">>;
        Update: Partial<Pick<ProfileRow, "username">>;
        Relationships: [];
      };
      algorithm_progress: {
        Row: AlgorithmProgressRow;
        Insert: Pick<
          AlgorithmProgressRow,
          "user_id" | "module" | "algorithm" | "total_steps"
        > &
          Partial<
            Pick<
              AlgorithmProgressRow,
              "current_step" | "best_score" | "completions"
            >
          >;
        Update: Partial<
          Pick<
            AlgorithmProgressRow,
            "current_step" | "total_steps" | "best_score" | "completions"
          >
        >;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
