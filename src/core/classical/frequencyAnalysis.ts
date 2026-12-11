import type { FrequencyEntry } from "../../types/crypto.types";
import { runCaesar } from "./caesar";

// Frecvențe aproximative ale literelor A-Z în limba engleză (în procente)
export const ENGLISH_LETTER_FREQUENCIES: Record<string, number> = {
  E: 12.7,
  T: 9.06,
  A: 8.17,
  O: 7.51,
  I: 6.97,
  N: 6.75,
  S: 6.33,
  H: 6.09,
  R: 5.99,
  D: 4.25,
  L: 4.03,
  C: 2.78,
  U: 2.76,
  M: 2.41,
  W: 2.36,
  F: 2.23,
  G: 2.02,
  Y: 1.97,
  P: 1.93,
  B: 1.49,
  V: 0.98,
  K: 0.77,
  J: 0.15,
  X: 0.15,
  Q: 0.1,
  Z: 0.07,
};

export function analyzeLetterFrequency(text: string): FrequencyEntry[] {
  const counts = new Map<string, number>();
  let totalLetters = 0;

  for (const char of text) {
    const upper = char.toUpperCase();
    if (upper >= "A" && upper <= "Z") {
      counts.set(upper, (counts.get(upper) ?? 0) + 1);
      totalLetters += 1;
    }
  }

  const entries: FrequencyEntry[] = [];
  for (let code = 65; code <= 90; code++) {
    const letter = String.fromCharCode(code);
    const count = counts.get(letter) ?? 0;
    const percentage =
      totalLetters > 0 ? Number(((count / totalLetters) * 100).toFixed(2)) : 0;
    entries.push({
      char: letter,
      count,
      percentage,
    });
  }

  return entries.sort(
    (a, b) => b.count - a.count || a.char.localeCompare(b.char),
  );
}

// Calculează scorul chi-pătrat (mai mic = distribuție mai apropiată de engleză)
export function calculateChiSquaredScore(
  text: string,
  expectedFrequencies: Record<string, number> = ENGLISH_LETTER_FREQUENCIES,
): number {
  const observed = analyzeLetterFrequency(text);
  const totalLetters = observed.reduce((acc, item) => acc + item.count, 0);

  if (totalLetters === 0) {
    return Number.POSITIVE_INFINITY;
  }

  let chiSquared = 0;
  for (const item of observed) {
    const expectedPct = expectedFrequencies[item.char] ?? 0;
    const expectedCount = (expectedPct / 100) * totalLetters;
    if (expectedCount > 0) {
      const diff = item.count - expectedCount;
      chiSquared += (diff * diff) / expectedCount;
    }
  }

  return Number(chiSquared.toFixed(4));
}

// Estimează cea mai probabilă deplasare Cezar pentru un ciphertext
export function estimateCaesarShift(ciphertext: string): {
  bestShift: number;
  decryptedPreview: string;
  chiSquared: number;
} {
  let bestShift = 0;
  let bestScore = Number.POSITIVE_INFINITY;
  let bestText = ciphertext;

  for (let shift = 0; shift < 26; shift++) {
    const candidate = runCaesar(ciphertext, shift, "decrypt").finalOutput;
    const score = calculateChiSquaredScore(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestShift = shift;
      bestText = candidate;
    }
  }

  return {
    bestShift,
    decryptedPreview: bestText,
    chiSquared: bestScore,
  };
}

export interface FrequencyAnalysisOutput {
  entries: FrequencyEntry[];
  totalLetters: number;
  length: number;
  estimate: {
    bestShift: number;
    decryptedPreview: string;
    chiSquared: number;
  };
}

export function runFrequencyAnalysis(
  text: string,
): import("../../types/crypto.types").AlgorithmResult<unknown, FrequencyAnalysisOutput> {
  const entries = analyzeLetterFrequency(text);
  const totalLetters = entries.reduce((total, entry) => total + entry.count, 0);
  const estimate = estimateCaesarShift(text);

  return {
    algorithm: "Frequency Analysis",
    steps: [
      {
        stepNumber: 0,
        title: "Analiza distribuției literelor",
        description: `S-au analizat ${totalLetters} litere din text.`,
        state: {
          entries,
          estimate,
        },
      },
    ],
    finalOutput: {
      entries,
      totalLetters,
      length: totalLetters,
      estimate,
    },
    metadata: {
      totalLetters,
      totalEntries: entries.length,
    },
  };
}
