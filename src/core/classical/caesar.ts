import type {
  AlgorithmResult,
  CryptoStep,
  TextAlgorithmResult,
} from "../../types/crypto.types";
import {
  getDifferingBitIndices,
  textToBytes,
  toDataRepresentation,
} from "../utils/bitOperations";

export interface CaesarStepState {
  currentIndex: number;
  originalChar: string;
  mappedChar: string;
  shift: number;
  currentText: string;
}

export interface CaesarCandidate {
  shift: number;
  decryptedText: string;
}

export type CaesarMode = "encrypt" | "decrypt";

function normalizeShift(shift: number): number {
  return ((shift % 26) + 26) % 26;
}

function shiftChar(char: string, shift: number): string {
  const code = char.charCodeAt(0);

  // Majuscule A-Z (65-90)
  if (code >= 65 && code <= 90) {
    const offset = (code - 65 + shift) % 26;
    return String.fromCharCode(65 + offset);
  }

  // Minuscule a-z (97-122)
  if (code >= 97 && code <= 122) {
    const offset = (code - 97 + shift) % 26;
    return String.fromCharCode(97 + offset);
  }

  return char;
}

export function runCaesar(
  input: string,
  shift: number,
  mode: "encrypt" | "decrypt" = "encrypt",
): TextAlgorithmResult<CaesarStepState> {
  const normalizedShift = normalizeShift(shift);
  const effectiveShift =
    mode === "encrypt" ? normalizedShift : (26 - normalizedShift) % 26;

  const steps: CryptoStep<CaesarStepState>[] = [];
  let previousBytes = textToBytes(input);
  let currentChars = input.split("");

  steps.push({
    stepNumber: 0,
    title: "Stare inițială",
    description: `Text de intrare (${mode === "encrypt" ? "criptare" : "decriptare"}), deplasare ${normalizedShift}.`,
    state: {
      currentIndex: -1,
      originalChar: "",
      mappedChar: "",
      shift: normalizedShift,
      currentText: input,
    },
    representation: toDataRepresentation(previousBytes),
    changedBitIndices: [],
  });

  for (let i = 0; i < input.length; i++) {
    const originalChar = input[i];
    const mappedChar = shiftChar(originalChar, effectiveShift);
    currentChars[i] = mappedChar;
    const currentText = currentChars.join("");
    const currentBytes = textToBytes(currentText);
    const changedBitIndices = getDifferingBitIndices(
      previousBytes,
      currentBytes,
    );

    steps.push({
      stepNumber: i + 1,
      title: `Caracterul ${i + 1}: '${originalChar}' → '${mappedChar}'`,
      description:
        originalChar === mappedChar
          ? `'${originalChar}' nu este literă latină A–Z/a–z și rămâne neschimbat.`
          : `'${originalChar}' deplasat cu ${effectiveShift} poziții în alfabet devine '${mappedChar}'.`,
      state: {
        currentIndex: i,
        originalChar,
        mappedChar,
        shift: normalizedShift,
        currentText,
      },
      representation: toDataRepresentation(currentBytes),
      changedBitIndices,
    });

    previousBytes = currentBytes;
  }

  const finalOutput = currentChars.join("");

  return {
    algorithm: "Caesar Cipher",
    steps,
    finalOutput,
    textOutput: finalOutput,
    metadata: {
      mode,
      shift: normalizedShift,
      totalSteps: steps.length,
    },
  };
}

export function bruteForceCaesar(ciphertext: string): CaesarCandidate[] {
  const candidates: CaesarCandidate[] = [];
  for (let shift = 1; shift <= 25; shift++) {
    const result = runCaesar(ciphertext, shift, "decrypt");
    candidates.push({
      shift,
      decryptedText: result.finalOutput,
    });
  }
  return candidates;
}
