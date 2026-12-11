import type {
  AlgorithmResult,
  CryptoStep,
  DataRepresentation,
} from "../../types/crypto.types";
import {
  bytesToBinary,
  bytesToHex,
  bytesToText,
  getDifferingBitIndices,
  rotl32,
} from "../utils/bitOperations";
import { invSubByte, subByte } from "../asymmetric/sbox";

export type AesOperationName =
  | "Initial AddRoundKey"
  | "SubBytes"
  | "ShiftRows"
  | "MixColumns"
  | "AddRoundKey"
  | "InvShiftRows"
  | "InvSubBytes"
  | "InvMixColumns"
  | "Final Output";

export interface AesStepState {
  round: number; // 0 pentru inițial, 1..10 la criptare, 10..0 la decriptare
  operation: AesOperationName;
  stateMatrixHex: string[][]; // 4x4 octeți în hex (column-major: state[row][col])
  roundKeyHex: string[][]; // 4x4 octeți în hex
  blockHex: string;
}

const RCON: number[] = [
  0x01000000, 0x02000000, 0x04000000, 0x08000000, 0x10000000, 0x20000000,
  0x40000000, 0x80000000, 0x1b000000, 0x36000000,
];

function assertExact16Bytes(bytes: Uint8Array, label: string): void {
  if (bytes.length !== 16) {
    throw new Error(
      `${label} pentru AES-128 trebuie să aibă exact 16 octeți (primit: ${bytes.length}).`,
    );
  }
}

// În FIPS-197, blocul de 16 octeți se așază pe coloane: index = row + 4 * col
function bytesToState(block: Uint8Array): number[][] {
  const state: number[][] = Array.from({ length: 4 }, () =>
    Array<number>(4).fill(0),
  );
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      state[row][col] = block[row + 4 * col];
    }
  }
  return state;
}

function stateToBytes(state: number[][]): Uint8Array {
  const out = new Uint8Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      out[row + 4 * col] = state[row][col] & 0xff;
    }
  }
  return out;
}

function cloneState(state: number[][]): number[][] {
  return state.map((r) => [...r]);
}

function stateToHexMatrix(state: number[][]): string[][] {
  return state.map((r) =>
    r.map((b) => (b & 0xff).toString(16).padStart(2, "0")),
  );
}

function toAesRepresentation(bytes: Uint8Array): DataRepresentation {
  return {
    text: bytesToText(bytes),
    hex: bytesToHex(bytes),
    binary: bytesToBinary(bytes),
  };
}

// Înmulțire în câmpul Galois GF(2^8) cu polinomul ireductibil x^8 + x^4 + x^3 + x + 1 (0x1b)
export function gfMul(a: number, b: number): number {
  let x = a & 0xff;
  let y = b & 0xff;
  let result = 0;

  while (y > 0) {
    if ((y & 1) !== 0) {
      result ^= x;
    }
    const highBitSet = (x & 0x80) !== 0;
    x = (x << 1) & 0xff;
    if (highBitSet) {
      x ^= 0x1b;
    }
    y >>>= 1;
  }

  return result;
}

function subWord(word: number): number {
  const b0 = subByte((word >>> 24) & 0xff);
  const b1 = subByte((word >>> 16) & 0xff);
  const b2 = subByte((word >>> 8) & 0xff);
  const b3 = subByte(word & 0xff);
  return ((b0 << 24) | (b1 << 16) | (b2 << 8) | b3) >>> 0;
}

// Expansiunea cheii AES-128: 4 cuvinte inițiale -> 44 cuvinte (11 chei de rundă a câte 16 octeți)
export function expandKey128(key: Uint8Array): Uint8Array[] {
  assertExact16Bytes(key, "Cheia");
  const w = new Uint32Array(44);

  for (let i = 0; i < 4; i++) {
    w[i] =
      ((key[4 * i] << 24) |
        (key[4 * i + 1] << 16) |
        (key[4 * i + 2] << 8) |
        key[4 * i + 3]) >>>
      0;
  }

  for (let i = 4; i < 44; i++) {
    let temp = w[i - 1];
    if (i % 4 === 0) {
      temp = (subWord(rotl32(temp, 8)) ^ RCON[i / 4 - 1]) >>> 0;
    }
    w[i] = (w[i - 4] ^ temp) >>> 0;
  }

  const roundKeys: Uint8Array[] = [];
  for (let round = 0; round <= 10; round++) {
    const rk = new Uint8Array(16);
    for (let col = 0; col < 4; col++) {
      const word = w[round * 4 + col];
      rk[4 * col] = (word >>> 24) & 0xff;
      rk[4 * col + 1] = (word >>> 16) & 0xff;
      rk[4 * col + 2] = (word >>> 8) & 0xff;
      rk[4 * col + 3] = word & 0xff;
    }
    roundKeys.push(rk);
  }

  return roundKeys;
}

function opSubBytes(state: number[][]): void {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      state[r][c] = subByte(state[r][c]);
    }
  }
}

function opInvSubBytes(state: number[][]): void {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      state[r][c] = invSubByte(state[r][c]);
    }
  }
}

function opShiftRows(state: number[][]): void {
  // Rândul 0: 0, Rândul 1: stânga 1, Rândul 2: stânga 2, Rândul 3: stânga 3
  for (let r = 1; r < 4; r++) {
    const rowCopy = [...state[r]];
    for (let c = 0; c < 4; c++) {
      state[r][c] = rowCopy[(c + r) % 4];
    }
  }
}

function opInvShiftRows(state: number[][]): void {
  for (let r = 1; r < 4; r++) {
    const rowCopy = [...state[r]];
    for (let c = 0; c < 4; c++) {
      state[r][c] = rowCopy[(c - r + 4) % 4];
    }
  }
}

function opMixColumns(state: number[][]): void {
  for (let c = 0; c < 4; c++) {
    const s0 = state[0][c];
    const s1 = state[1][c];
    const s2 = state[2][c];
    const s3 = state[3][c];

    state[0][c] = (gfMul(0x02, s0) ^ gfMul(0x03, s1) ^ s2 ^ s3) & 0xff;
    state[1][c] = (s0 ^ gfMul(0x02, s1) ^ gfMul(0x03, s2) ^ s3) & 0xff;
    state[2][c] = (s0 ^ s1 ^ gfMul(0x02, s2) ^ gfMul(0x03, s3)) & 0xff;
    state[3][c] = (gfMul(0x03, s0) ^ s1 ^ s2 ^ gfMul(0x02, s3)) & 0xff;
  }
}

function opInvMixColumns(state: number[][]): void {
  for (let c = 0; c < 4; c++) {
    const s0 = state[0][c];
    const s1 = state[1][c];
    const s2 = state[2][c];
    const s3 = state[3][c];

    state[0][c] =
      (gfMul(0x0e, s0) ^ gfMul(0x0b, s1) ^ gfMul(0x0d, s2) ^ gfMul(0x09, s3)) &
      0xff;
    state[1][c] =
      (gfMul(0x09, s0) ^ gfMul(0x0e, s1) ^ gfMul(0x0b, s2) ^ gfMul(0x0d, s3)) &
      0xff;
    state[2][c] =
      (gfMul(0x0d, s0) ^ gfMul(0x09, s1) ^ gfMul(0x0e, s2) ^ gfMul(0x0b, s3)) &
      0xff;
    state[3][c] =
      (gfMul(0x0b, s0) ^ gfMul(0x0d, s1) ^ gfMul(0x09, s2) ^ gfMul(0x0e, s3)) &
      0xff;
  }
}

function opAddRoundKey(state: number[][], roundKeyBytes: Uint8Array): void {
  const rkState = bytesToState(roundKeyBytes);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      state[r][c] = (state[r][c] ^ rkState[r][c]) & 0xff;
    }
  }
}

export function runAes128Block(
  block: Uint8Array,
  key: Uint8Array,
  mode: "encrypt" | "decrypt" = "encrypt",
): AlgorithmResult<AesStepState, Uint8Array> {
  assertExact16Bytes(block, "Blocul de date");
  const roundKeys = expandKey128(key);
  const steps: CryptoStep<AesStepState>[] = [];

  let state = bytesToState(block);
  let stepCounter = 0;
  let previousBytes: Uint8Array = new Uint8Array(block);
  const pushStep = (
    round: number,
    operation: AesOperationName,
    description: string,
    roundKeyBytes: Uint8Array,
  ) => {
    const currentBytes = stateToBytes(state);
    const changedBitIndices = getDifferingBitIndices(
      previousBytes,
      currentBytes,
    );

    steps.push({
      stepNumber: stepCounter++,
      title: `Runda ${round} — ${operation}`,
      description,
      state: {
        round,
        operation,
        stateMatrixHex: stateToHexMatrix(state),
        roundKeyHex: stateToHexMatrix(bytesToState(roundKeyBytes)),
        blockHex: bytesToHex(currentBytes),
      },
      representation: toAesRepresentation(currentBytes),
      changedBitIndices,
    });

    previousBytes = currentBytes;
  };

  if (mode === "encrypt") {
    opAddRoundKey(state, roundKeys[0]);
    pushStep(
      0,
      "Initial AddRoundKey",
      "XOR inițial între blocul de intrare și cheia de rundă 0.",
      roundKeys[0],
    );

    for (let round = 1; round <= 9; round++) {
      opSubBytes(state);
      pushStep(
        round,
        "SubBytes",
        "Fiecare octet este înlocuit prin S-box-ul AES.",
        roundKeys[round],
      );

      opShiftRows(state);
      pushStep(
        round,
        "ShiftRows",
        "Rândurile 1, 2 și 3 sunt deplasate circular la stânga cu 1, 2 și 3 poziții.",
        roundKeys[round],
      );

      opMixColumns(state);
      pushStep(
        round,
        "MixColumns",
        "Fiecare coloană este combinată liniar în GF(2^8).",
        roundKeys[round],
      );

      opAddRoundKey(state, roundKeys[round]);
      pushStep(
        round,
        "AddRoundKey",
        `XOR cu cheia de rundă ${round}.`,
        roundKeys[round],
      );
    }

    // Runda 10 (fără MixColumns)
    opSubBytes(state);
    pushStep(
      10,
      "SubBytes",
      "Runda finală (10): substituție prin S-box.",
      roundKeys[10],
    );

    opShiftRows(state);
    pushStep(
      10,
      "ShiftRows",
      "Runda finală (10): deplasare rânduri.",
      roundKeys[10],
    );

    opAddRoundKey(state, roundKeys[10]);
    pushStep(
      10,
      "AddRoundKey",
      "Runda finală (10): XOR cu cheia de rundă 10 (fără MixColumns).",
      roundKeys[10],
    );
  } else {
    opAddRoundKey(state, roundKeys[10]);
    pushStep(
      10,
      "AddRoundKey",
      "Decriptare: XOR inițial cu cheia de rundă 10.",
      roundKeys[10],
    );

    for (let round = 9; round >= 1; round--) {
      opInvShiftRows(state);
      pushStep(
        round,
        "InvShiftRows",
        "Deplasare inversă a rândurilor.",
        roundKeys[round],
      );

      opInvSubBytes(state);
      pushStep(
        round,
        "InvSubBytes",
        "Substituție inversă prin S-box invers.",
        roundKeys[round],
      );

      opAddRoundKey(state, roundKeys[round]);
      pushStep(
        round,
        "AddRoundKey",
        `XOR cu cheia de rundă ${round}.`,
        roundKeys[round],
      );

      opInvMixColumns(state);
      pushStep(
        round,
        "InvMixColumns",
        "Combinare inversă a coloanelor în GF(2^8).",
        roundKeys[round],
      );
    }

    opInvShiftRows(state);
    pushStep(
      0,
      "InvShiftRows",
      "Etapa finală decriptare: deplasare inversă a rândurilor.",
      roundKeys[0],
    );

    opInvSubBytes(state);
    pushStep(
      0,
      "InvSubBytes",
      "Etapa finală decriptare: substituție inversă prin S-box invers.",
      roundKeys[0],
    );

    opAddRoundKey(state, roundKeys[0]);
    pushStep(
      0,
      "Initial AddRoundKey",
      "Etapa finală decriptare: XOR cu cheia de rundă 0.",
      roundKeys[0],
    );
  }

  const finalOutput = stateToBytes(state);

  return {
    algorithm: "AES-128 (Single Block)",
    steps,
    finalOutput,
    metadata: {
      mode,
      blockSizeBytes: 16,
      keySizeBits: 128,
      rounds: 10,
      finalHex: bytesToHex(finalOutput),
      totalSteps: steps.length,
    },
  };
}
