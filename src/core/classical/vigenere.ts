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

export interface VigenereStepState {
  currentIndex: number;
  originalChar: string;
  keyChar: string | null;
  shift: number;
  mappedChar: string;
  currentText: string;
}

export type VigenereMode = "encrypt" | "decrypt";

function cleanKeyLetters(key: string): string {
  return key.replace(/[^a-zA-Z]/g, "").toUpperCase();
}

function transformLetter(
  char: string,
  shift: number,
  mode: "encrypt" | "decrypt",
): string {
  const code = char.charCodeAt(0);
  const signedShift = mode === "encrypt" ? shift : -shift;

  if (code >= 65 && code <= 90) {
    const offset = (((code - 65 + signedShift) % 26) + 26) % 26;
    return String.fromCharCode(65 + offset);
  }

  if (code >= 97 && code <= 122) {
    const offset = (((code - 97 + signedShift) % 26) + 26) % 26;
    return String.fromCharCode(97 + offset);
  }

  return char;
}

export function runVigenere(
  input: string,
  key: string,
  mode: "encrypt" | "decrypt" = "encrypt",
): TextAlgorithmResult<VigenereStepState> {
  const normalizedKey = cleanKeyLetters(key);
  if (normalizedKey.length === 0) {
    throw new Error(
      "Cheia pentru cifrul Vigenère trebuie să conțină cel puțin o literă (A–Z).",
    );
  }

  const steps: CryptoStep<VigenereStepState>[] = [];
  let previousBytes = textToBytes(input);
  const currentChars = input.split("");
  let keyLetterIndex = 0;

  steps.push({
    stepNumber: 0,
    title: "Stare inițială",
    description: `Text de intrare (${mode === "encrypt" ? "criptare" : "decriptare"}) cu cheia "${normalizedKey}".`,
    state: {
      currentIndex: -1,
      originalChar: "",
      keyChar: null,
      shift: 0,
      mappedChar: "",
      currentText: input,
    },
    representation: toDataRepresentation(previousBytes),
    changedBitIndices: [],
  });

  for (let i = 0; i < input.length; i++) {
    const originalChar = input[i];
    const isLetter = /[a-zA-Z]/.test(originalChar);

    if (!isLetter) {
      const currentText = currentChars.join("");
      const currentBytes = textToBytes(currentText);
      const changedBitIndices = getDifferingBitIndices(
        previousBytes,
        currentBytes,
      );

      steps.push({
        stepNumber: i + 1,
        title: `Caracterul ${i + 1}: '${originalChar}' păstrat`,
        description: `'${originalChar}' nu este literă A–Z/a–z, așa că nu avansează cheia și rămâne neschimbat.`,
        state: {
          currentIndex: i,
          originalChar,
          keyChar: null,
          shift: 0,
          mappedChar: originalChar,
          currentText,
        },
        representation: toDataRepresentation(currentBytes),
        changedBitIndices,
      });

      previousBytes = currentBytes;
      continue;
    }

    const keyChar = normalizedKey[keyLetterIndex % normalizedKey.length];
    const shift = keyChar.charCodeAt(0) - 65;
    const mappedChar = transformLetter(originalChar, shift, mode);
    keyLetterIndex += 1;

    currentChars[i] = mappedChar;
    const currentText = currentChars.join("");
    const currentBytes = textToBytes(currentText);
    const changedBitIndices = getDifferingBitIndices(
      previousBytes,
      currentBytes,
    );

    steps.push({
      stepNumber: i + 1,
      title: `Caracterul ${i + 1}: '${originalChar}' → '${mappedChar}' (cheie '${keyChar}')`,
      description:
        mode === "encrypt"
          ? `Litera '${keyChar}' dă deplasarea +${shift}, transformând '${originalChar}' în '${mappedChar}'.`
          : `Litera '${keyChar}' dă deplasarea -${shift}, revenind de la '${originalChar}' la '${mappedChar}'.`,
      state: {
        currentIndex: i,
        originalChar,
        keyChar,
        shift,
        mappedChar,
        currentText,
      },
      representation: toDataRepresentation(currentBytes),
      changedBitIndices,
    });

    previousBytes = currentBytes;
  }

  const finalOutput = currentChars.join("");

  return {
    algorithm: "Vigenère Cipher",
    steps,
    finalOutput,
    textOutput: finalOutput,
    metadata: {
      mode,
      key: normalizedKey,
      totalSteps: steps.length,
    },
  };
}
