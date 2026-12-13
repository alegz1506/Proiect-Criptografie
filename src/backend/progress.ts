import type { CryptoSupabaseClient } from "./client";
import type { AlgorithmProgressRow } from "./database.types";
import {
  MODULE_ALGORITHMS,
  MODULE_IDS,
  moduleOf,
  type AlgorithmId,
  type ModuleId,
} from "./algorithms";

export interface ModuleProgressSummary {
  module: ModuleId;
  /** Media procentelor algoritmilor din modul (cei neîncepuți contează 0%). */
  percentage: number;
  /** Suma celor mai bune scoruri din modul. */
  totalScore: number;
  algorithms: Array<{
    algorithm: AlgorithmId;
    percentage: number;
    bestScore: number;
    completions: number;
  }>;
}

function assertInt(value: number, min: number, max: number, label: string) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${label} trebuie să fie întreg în [${min}, ${max}].`);
  }
}

/** Progres (pas atins / total pași) și scor per algoritm. */
export function createProgressService(supabase: CryptoSupabaseClient) {
  async function userId(): Promise<string> {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw new Error("Utilizatorul nu este autentificat.");
    return data.user.id;
  }

  async function getAlgorithmProgress(
    algorithm: AlgorithmId,
  ): Promise<AlgorithmProgressRow | null> {
    const uid = await userId();
    const { data, error } = await supabase
      .from("algorithm_progress")
      .select("*")
      .eq("user_id", uid)
      .eq("algorithm", algorithm)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async function getAllProgress(): Promise<AlgorithmProgressRow[]> {
    const uid = await userId();
    const { data, error } = await supabase
      .from("algorithm_progress")
      .select("*")
      .eq("user_id", uid);
    if (error) throw error;
    return data ?? [];
  }

  return {
    getAlgorithmProgress,
    getAllProgress,

    /**
     * Salvează pasul atins în StepController (ex. 7 din 12).
     * Se păstrează pasul cel mai avansat: revenirea cu „Pasul anterior”
     * nu scade progresul.
     */
    async saveStep(
      algorithm: AlgorithmId,
      currentStep: number,
      totalSteps: number,
    ): Promise<AlgorithmProgressRow> {
      assertInt(totalSteps, 1, Number.MAX_SAFE_INTEGER, "totalSteps");
      assertInt(currentStep, 0, totalSteps, "currentStep");
      const uid = await userId();
      const existing = await getAlgorithmProgress(algorithm);
      const sameTotal = existing?.total_steps === totalSteps;
      const step = sameTotal
        ? Math.max(existing!.current_step, currentStep)
        : currentStep;

      const { data, error } = await supabase
        .from("algorithm_progress")
        .upsert(
          {
            user_id: uid,
            module: moduleOf(algorithm),
            algorithm,
            current_step: step,
            total_steps: totalSteps,
          },
          { onConflict: "user_id,algorithm" },
        )
        .select()
        .single();
      if (error) throw error;
      return data;
    },

    /**
     * Înregistrează o parcurgere completă cu scorul obținut (0–100):
     * incrementează `completions` și păstrează cel mai bun scor.
     */
    async recordScore(
      algorithm: AlgorithmId,
      score: number,
      totalSteps: number,
    ): Promise<AlgorithmProgressRow> {
      assertInt(score, 0, 100, "score");
      assertInt(totalSteps, 1, Number.MAX_SAFE_INTEGER, "totalSteps");
      const uid = await userId();
      const existing = await getAlgorithmProgress(algorithm);

      const { data, error } = await supabase
        .from("algorithm_progress")
        .upsert(
          {
            user_id: uid,
            module: moduleOf(algorithm),
            algorithm,
            current_step: totalSteps,
            total_steps: totalSteps,
            best_score: Math.max(existing?.best_score ?? 0, score),
            completions: (existing?.completions ?? 0) + 1,
          },
          { onConflict: "user_id,algorithm" },
        )
        .select()
        .single();
      if (error) throw error;
      return data;
    },

    /** Șterge progresul unui algoritm (sau tot progresul, fără argument). */
    async resetProgress(algorithm?: AlgorithmId): Promise<void> {
      const uid = await userId();
      let query = supabase.from("algorithm_progress").delete().eq("user_id", uid);
      if (algorithm) query = query.eq("algorithm", algorithm);
      const { error } = await query;
      if (error) throw error;
    },

    /** Progres agregat pe cele 4 module (pentru pagina principală / profil). */
    async getModuleSummary(): Promise<ModuleProgressSummary[]> {
      return summarizeByModule(await getAllProgress());
    },
  };
}

/** Funcție pură, testabilă fără Supabase. */
export function summarizeByModule(
  rows: AlgorithmProgressRow[],
): ModuleProgressSummary[] {
  const byAlgorithm = new Map(rows.map((r) => [r.algorithm, r]));
  return MODULE_IDS.map((module) => {
    const algorithms = MODULE_ALGORITHMS[module].map((algorithm) => {
      const row = byAlgorithm.get(algorithm);
      return {
        algorithm,
        percentage: row ? Number(row.percentage) : 0,
        bestScore: row?.best_score ?? 0,
        completions: row?.completions ?? 0,
      };
    });
    const percentage =
      algorithms.reduce((sum, a) => sum + a.percentage, 0) / algorithms.length;
    return {
      module,
      percentage: Math.round(percentage * 100) / 100,
      totalScore: algorithms.reduce((sum, a) => sum + a.bestScore, 0),
      algorithms,
    };
  });
}

export type ProgressService = ReturnType<typeof createProgressService>;
