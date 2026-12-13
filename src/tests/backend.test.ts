import {
  ALGORITHM_IDS,
  MODULE_IDS,
  isAlgorithmId,
  moduleOf,
} from "../backend/algorithms";
import { summarizeByModule } from "../backend/progress";
import type { AlgorithmProgressRow } from "../backend/database.types";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function row(
  partial: Pick<AlgorithmProgressRow, "module" | "algorithm"> &
    Partial<AlgorithmProgressRow>,
): AlgorithmProgressRow {
  return {
    user_id: "u",
    current_step: 0,
    total_steps: 10,
    percentage: 0,
    best_score: 0,
    completions: 0,
    updated_at: "",
    ...partial,
  };
}

function runBackendTests(): void {
  assertTrue(MODULE_IDS.length === 4, "4 module (clasic, simetric, hash, asimetric)");
  assertTrue(ALGORITHM_IDS.length === 11, "11 algoritmi din document");
  assertTrue(moduleOf("caesar") === "classical", "caesar -> classical");
  assertTrue(moduleOf("des") === "symmetric", "des -> symmetric");
  assertTrue(moduleOf("md5") === "hashing", "md5 -> hashing");
  assertTrue(moduleOf("diffie-hellman") === "asymmetric", "diffie-hellman -> asymmetric");
  assertTrue(isAlgorithmId("aes-128") && !isAlgorithmId("blowfish"), "isAlgorithmId");

  const empty = summarizeByModule([]);
  assertTrue(
    empty.every((m) => m.percentage === 0 && m.totalScore === 0),
    "sumar gol: 0% și scor 0 pe toate modulele",
  );

  const summary = summarizeByModule([
    row({ module: "symmetric", algorithm: "aes-128", percentage: 100, best_score: 80 }),
    row({ module: "symmetric", algorithm: "des", percentage: 50, best_score: 40 }),
    row({ module: "classical", algorithm: "caesar", percentage: 100, best_score: 100 }),
  ]);
  const sym = summary.find((m) => m.module === "symmetric")!;
  const cls = summary.find((m) => m.module === "classical")!;
  assertTrue(sym.percentage === 75, "simetric: (100 + 50) / 2 = 75%");
  assertTrue(sym.totalScore === 120, "simetric: scor total 120");
  assertTrue(cls.percentage === 25, "clasic: 100 / 4 algoritmi = 25%");
}

runBackendTests();
