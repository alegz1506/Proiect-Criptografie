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

export interface PlayfairPair {
  originalPair: string;
  mappedPair: string;
  rule: "same-row" | "same-col" | "rectangle";
  positions: {
    first: [number, number];
    second: [number, number];
    mappedFirst: [number, number];
    mappedSecond: [number, number];
  };
}

export interface PlayfairStepState {
  matrix: string[][];
  preparedText: string;
  pairIndex: number;
  currentPair: PlayfairPair | null;
  currentOutput: string;
}

export type PlayfairMode = "encrypt" | "decrypt";

const ALPHABET_25 = "ABCDEFGHIKLMNOPQRSTUVWXYZ"; // I și J sunt unite în 'I'

function normalizePlayfairText(text: string): string {
  return text
    .toUpperCase()
    .replace(/J/g, "I")
    .replace(/[^A-Z]/g, "");
}

export function buildPlayfairMatrix(key: string): string[][] {
  const cleanedKey = normalizePlayfairText(key);
  const seen = new Set<string>();
  const chars: string[] = [];

  for (const ch of `${cleanedKey}${ALPHABET_25}`) {
    if (!seen.has(ch)) {
      seen.add(ch);
      chars.push(ch);
    }
  }

  const matrix: string[][] = [];
  for (let row = 0; row < 5; row++) {
    matrix.push(chars.slice(row * 5, row * 5 + 5));
  }
  return matrix;
}

function findPosition(matrix: string[][], letter: string): [number, number] {
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (matrix[r][c] === letter) {
        return [r, c];
      }
    }
  }
  throw new Error(`Litera '${letter}' nu a fost găsită în matricea Playfair.`);
}

export function preparePlayfairDigraphs(
  text: string,
  filler = "X",
): {
  preparedText: string;
  digraphs: string[];
} {
  const cleanFiller = normalizePlayfairText(filler)[0] || "X";
  const letters = normalizePlayfairText(text).split("");
  const digraphs: string[] = [];
  let i = 0;

  while (i < letters.length) {
    const first = letters[i];
    const second = letters[i + 1];

    if (!second) {
      digraphs.push(`${first}${cleanFiller}`);
      i += 1;
    } else if (first === second) {
      digraphs.push(`${first}${cleanFiller}`);
      i += 1;
    } else {
      digraphs.push(`${first}${second}`);
      i += 2;
    }
  }

  return {
    preparedText: digraphs.join(""),
    digraphs,
  };
}

function mod5(n: number): number {
  return ((n % 5) + 5) % 5;
}

export function runPlayfair(
  input: string,
  key: string,
  mode: "encrypt" | "decrypt" = "encrypt",
  filler = "X",
): TextAlgorithmResult<PlayfairStepState> {
  const matrix = buildPlayfairMatrix(key);
  const { preparedText, digraphs } = preparePlayfairDigraphs(input, filler);
  const delta = mode === "encrypt" ? 1 : -1;

  const steps: CryptoStep<PlayfairStepState>[] = [];
  let previousBytes = textToBytes("");
  let outputSoFar = "";

  steps.push({
    stepNumber: 0,
    title: "Inițializare matrice 5×5 și digrame",
    description: `Matrice generată din cheia "${key || "gol"}". Text pregătit (${digraphs.length} perechi): ${digraphs.join(" ") || "(gol)"}.`,
    state: {
      matrix,
      preparedText,
      pairIndex: -1,
      currentPair: null,
      currentOutput: "",
    },
    representation: toDataRepresentation(previousBytes),
    changedBitIndices: [],
    highlightCells: [],
  });

  digraphs.forEach((pair, idx) => {
    const a = pair[0];
    const b = pair[1];
    const [r1, c1] = findPosition(matrix, a);
    const [r2, c2] = findPosition(matrix, b);

    let rule: PlayfairPair["rule"];
    let mappedFirstPos: [number, number];
    let mappedSecondPos: [number, number];
    let ruleLabel: string;

    if (r1 === r2) {
      rule = "same-row";
      mappedFirstPos = [r1, mod5(c1 + delta)];
      mappedSecondPos = [r2, mod5(c2 + delta)];
      ruleLabel = "aceeași linie";
    } else if (c1 === c2) {
      rule = "same-col";
      mappedFirstPos = [mod5(r1 + delta), c1];
      mappedSecondPos = [mod5(r2 + delta), c2];
      ruleLabel = "aceeași coloană";
    } else {
      rule = "rectangle";
      mappedFirstPos = [r1, c2];
      mappedSecondPos = [r2, c1];
      ruleLabel = "dreptunghi";
    }

    const mappedA = matrix[mappedFirstPos[0]][mappedFirstPos[1]];
    const mappedB = matrix[mappedSecondPos[0]][mappedSecondPos[1]];
    const mappedPair = `${mappedA}${mappedB}`;

    outputSoFar += mappedPair;
    const currentBytes = textToBytes(outputSoFar);
    const changedBitIndices = getDifferingBitIndices(
      previousBytes,
      currentBytes,
    );

    const currentPair: PlayfairPair = {
      originalPair: pair,
      mappedPair,
      rule,
      positions: {
        first: [r1, c1],
        second: [r2, c2],
        mappedFirst: mappedFirstPos,
        mappedSecond: mappedSecondPos,
      },
    };

    steps.push({
      stepNumber: idx + 1,
      title: `Perechea ${idx + 1}/${digraphs.length}: ${pair} → ${mappedPair} (${ruleLabel})`,
      description: `Literele (${a}, ${b}) la (${r1 + 1},${c1 + 1}) și (${r2 + 1},${c2 + 1}) se transformă prin regula „${ruleLabel}” în ${mappedPair}.`,
      state: {
        matrix,
        preparedText,
        pairIndex: idx,
        currentPair,
        currentOutput: outputSoFar,
      },
      representation: toDataRepresentation(currentBytes),
      changedBitIndices,
      highlightCells: [[r1, c1], [r2, c2], mappedFirstPos, mappedSecondPos],
    });

    previousBytes = currentBytes;
  });

  return {
    algorithm: "Playfair Cipher",
    steps,
    finalOutput: outputSoFar,
    textOutput: outputSoFar,
    metadata: {
      mode,
      preparedText,
      digraphCount: digraphs.length,
      totalSteps: steps.length,
    },
  };
}
