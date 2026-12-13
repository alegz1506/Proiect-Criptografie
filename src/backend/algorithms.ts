/**
 * Modulele și algoritmii din documentul de proiect (secțiunea 2).
 * Trebuie să rămână sincronizate cu constrângerile CHECK din
 * supabase/migrations/20261213000000_cont_progres_scoruri.sql.
 */
export const MODULE_ALGORITHMS = {
  classical: ["caesar", "vigenere", "playfair", "enigma"],
  symmetric: ["aes-128", "des"],
  hashing: ["sha-256", "md5", "hmac"],
  asymmetric: ["rsa", "diffie-hellman"],
} as const;

export type ModuleId = keyof typeof MODULE_ALGORITHMS;
export type AlgorithmId = (typeof MODULE_ALGORITHMS)[ModuleId][number];

export const MODULE_IDS = Object.keys(MODULE_ALGORITHMS) as ModuleId[];
export const ALGORITHM_IDS = MODULE_IDS.flatMap(
  (m) => MODULE_ALGORITHMS[m],
) as AlgorithmId[];

export function moduleOf(algorithm: AlgorithmId): ModuleId {
  const found = MODULE_IDS.find((m) =>
    (MODULE_ALGORITHMS[m] as readonly string[]).includes(algorithm),
  );
  if (!found) throw new Error(`Algoritm necunoscut: ${algorithm}`);
  return found;
}

export function isAlgorithmId(value: string): value is AlgorithmId {
  return (ALGORITHM_IDS as string[]).includes(value);
}
