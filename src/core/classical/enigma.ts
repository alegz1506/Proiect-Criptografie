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

export type RotorId = "I" | "II" | "III";

export interface EnigmaConfig {
  rotors?: readonly [RotorId, RotorId, RotorId] | [RotorId, RotorId, RotorId]; // [stânga, mijloc, dreapta]
  positions?: readonly [number | string, number | string, number | string] | [number, number, number] | string; // indici 0..25 sau litere A-Z
  plugboardPairs?: Array<[string, string]>; // ex. [['A', 'B'], ['C', 'D']]
  plugboard?: Array<[string, string]>;
  ringSettings?: readonly [number | string, number | string, number | string];
  reflector?: "B";
}

export interface EnigmaSignalTrace {
  inputChar: string;
  afterPlugboardIn: string;
  afterRightRotor: string;
  afterMiddleRotor: string;
  afterLeftRotor: string;
  afterReflector: string;
  afterLeftRotorBack: string;
  afterMiddleRotorBack: string;
  afterRightRotorBack: string;
  outputChar: string;
}

export interface EnigmaStepState {
  rotorPositions: [number, number, number];
  rotorLetters: [string, string, string];
  trace: EnigmaSignalTrace | null;
  currentOutput: string;
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const ROTORS: Record<RotorId, { wiring: string; notch: number }> = {
  I: { wiring: "EKMFLGDQVZNTOWYHXUSPAIBRCJ", notch: 16 }, // Q
  II: { wiring: "AJDKSIRUXBLHWTMCQGZNPYFVOE", notch: 4 }, // E
  III: { wiring: "BDFHJLCPRTXVZNYEIWGAKMUSQO", notch: 21 }, // V
};

const REFLECTOR_B = "YRUHQSLDPXNGOKMIEBFZCWVJAT";

function mod26(n: number): number {
  return ((n % 26) + 26) % 26;
}

function buildPlugboardMap(
  pairs: Array<[string, string]> = [],
): Map<string, string> {
  const map = new Map<string, string>();
  for (const [rawA, rawB] of pairs) {
    const a = rawA.toUpperCase();
    const b = rawB.toUpperCase();
    if (
      ALPHABET.includes(a) &&
      ALPHABET.includes(b) &&
      a !== b &&
      !map.has(a) &&
      !map.has(b)
    ) {
      map.set(a, b);
      map.set(b, a);
    }
  }
  return map;
}

function stepRotors(
  positions: [number, number, number],
  rotorIds: [RotorId, RotorId, RotorId],
): [number, number, number] {
  let [left, middle, right] = positions;
  const middleAtNotch = middle === ROTORS[rotorIds[1]].notch;
  const rightAtNotch = right === ROTORS[rotorIds[2]].notch;

  if (middleAtNotch) {
    left = mod26(left + 1);
    middle = mod26(middle + 1);
  } else if (rightAtNotch) {
    middle = mod26(middle + 1);
  }

  right = mod26(right + 1);
  return [left, middle, right];
}

function forwardThroughRotor(
  charIndex: number,
  rotorId: RotorId,
  position: number,
): number {
  const shiftedIn = mod26(charIndex + position);
  const wiredChar = ROTORS[rotorId].wiring[shiftedIn];
  const wiredIndex = wiredChar.charCodeAt(0) - 65;
  return mod26(wiredIndex - position);
}

function backwardThroughRotor(
  charIndex: number,
  rotorId: RotorId,
  position: number,
): number {
  const shiftedIn = mod26(charIndex + position);
  const targetChar = String.fromCharCode(65 + shiftedIn);
  const wiredIndex = ROTORS[rotorId].wiring.indexOf(targetChar);
  return mod26(wiredIndex - position);
}

function positionsToLetters(
  positions: [number, number, number],
): [string, string, string] {
  return [
    String.fromCharCode(65 + positions[0]),
    String.fromCharCode(65 + positions[1]),
    String.fromCharCode(65 + positions[2]),
  ];
}

function normalizePositions(
  positions:
    | readonly [number | string, number | string, number | string]
    | [number, number, number]
    | string
    | undefined,
): [number, number, number] {
  if (typeof positions === "string") {
    const letters = positions.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
    const padded = letters.padEnd(3, "A");
    return [
      mod26(padded.charCodeAt(0) - 65),
      mod26(padded.charCodeAt(1) - 65),
      mod26(padded.charCodeAt(2) - 65),
    ];
  }

  return [
    typeof positions?.[0] === "string"
      ? mod26((positions[0] as string).toUpperCase().charCodeAt(0) - 65)
      : mod26(positions?.[0] ?? 0),
    typeof positions?.[1] === "string"
      ? mod26((positions[1] as string).toUpperCase().charCodeAt(0) - 65)
      : mod26(positions?.[1] ?? 0),
    typeof positions?.[2] === "string"
      ? mod26((positions[2] as string).toUpperCase().charCodeAt(0) - 65)
      : mod26(positions?.[2] ?? 0),
  ];
}

export function runEnigma(
  input: string,
  config: EnigmaConfig = {},
): TextAlgorithmResult<EnigmaStepState> {
  const rotorIds: [RotorId, RotorId, RotorId] = config.rotors
    ? [config.rotors[0], config.rotors[1], config.rotors[2]]
    : [
    "I",
    "II",
    "III",
  ];
  let positions = normalizePositions(config.positions);
  const plugboard = buildPlugboardMap(
    config.plugboardPairs ?? config.plugboard,
  );

  const steps: CryptoStep<EnigmaStepState>[] = [];
  let previousBytes = textToBytes("");
  let outputSoFar = "";

  steps.push({
    stepNumber: 0,
    title: "Configurație inițială Enigma",
    description: `Rotoare: ${rotorIds.join("-")}, poziții inițiale: ${positionsToLetters(positions).join("")}.`,
    state: {
      rotorPositions: [...positions],
      rotorLetters: positionsToLetters(positions),
      trace: null,
      currentOutput: "",
    },
    representation: toDataRepresentation(previousBytes),
    changedBitIndices: [],
  });

  for (let i = 0; i < input.length; i++) {
    const upper = input[i].toUpperCase();

    if (!ALPHABET.includes(upper)) {
      outputSoFar += input[i];
      const currentBytes = textToBytes(outputSoFar);
      const changedBitIndices = getDifferingBitIndices(
        previousBytes,
        currentBytes,
      );

      steps.push({
        stepNumber: i + 1,
        title: `Caracterul ${i + 1}: '${input[i]}' păstrat`,
        description: `'${input[i]}' nu este literă A–Z; rotoarele nu avansează.`,
        state: {
          rotorPositions: [...positions],
          rotorLetters: positionsToLetters(positions),
          trace: null,
          currentOutput: outputSoFar,
        },
        representation: toDataRepresentation(currentBytes),
        changedBitIndices,
      });

      previousBytes = currentBytes;
      continue;
    }

    // 1. Avansare rotoare înainte de substituție
    positions = stepRotors(positions, rotorIds);

    // 2. Plugboard intrare
    const afterPlugInChar = plugboard.get(upper) ?? upper;
    let signal = afterPlugInChar.charCodeAt(0) - 65;

    // 3. Rotoare dreapta -> mijloc -> stânga
    signal = forwardThroughRotor(signal, rotorIds[2], positions[2]);
    const afterRight = String.fromCharCode(65 + signal);

    signal = forwardThroughRotor(signal, rotorIds[1], positions[1]);
    const afterMiddle = String.fromCharCode(65 + signal);

    signal = forwardThroughRotor(signal, rotorIds[0], positions[0]);
    const afterLeft = String.fromCharCode(65 + signal);

    // 4. Reflector
    const afterReflectorChar = REFLECTOR_B[signal];
    signal = afterReflectorChar.charCodeAt(0) - 65;

    // 5. Înapoi prin rotoare stânga -> mijloc -> dreapta
    signal = backwardThroughRotor(signal, rotorIds[0], positions[0]);
    const afterLeftBack = String.fromCharCode(65 + signal);

    signal = backwardThroughRotor(signal, rotorIds[1], positions[1]);
    const afterMiddleBack = String.fromCharCode(65 + signal);

    signal = backwardThroughRotor(signal, rotorIds[2], positions[2]);
    const afterRightBack = String.fromCharCode(65 + signal);

    // 6. Plugboard ieșire
    const finalChar = plugboard.get(afterRightBack) ?? afterRightBack;

    outputSoFar += finalChar;
    const currentBytes = textToBytes(outputSoFar);
    const changedBitIndices = getDifferingBitIndices(
      previousBytes,
      currentBytes,
    );

    const trace: EnigmaSignalTrace = {
      inputChar: upper,
      afterPlugboardIn: afterPlugInChar,
      afterRightRotor: afterRight,
      afterMiddleRotor: afterMiddle,
      afterLeftRotor: afterLeft,
      afterReflector: afterReflectorChar,
      afterLeftRotorBack: afterLeftBack,
      afterMiddleRotorBack: afterMiddleBack,
      afterRightRotorBack: afterRightBack,
      outputChar: finalChar,
    };

    const rotorLetters = positionsToLetters(positions);

    steps.push({
      stepNumber: i + 1,
      title: `Caracterul ${i + 1}: '${upper}' → '${finalChar}' (Rotoare: ${rotorLetters.join("")})`,
      description: `Traseu: ${upper} → [Plug:${afterPlugInChar}] → ${afterRight} → ${afterMiddle} → ${afterLeft} → [Ref:${afterReflectorChar}] → ${afterLeftBack} → ${afterMiddleBack} → ${afterRightBack} → ${finalChar}.`,
      state: {
        rotorPositions: [...positions],
        rotorLetters,
        trace,
        currentOutput: outputSoFar,
      },
      representation: toDataRepresentation(currentBytes),
      changedBitIndices,
    });

    previousBytes = currentBytes;
  }

  return {
    algorithm: "Enigma (Simplified 3-Rotor)",
    steps,
    finalOutput: outputSoFar,
    textOutput: outputSoFar,
    metadata: {
      rotors: rotorIds,
      totalSteps: steps.length,
    },
  };
}
