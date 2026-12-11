import type {
  AlgorithmResult,
  CryptoStep,
  DataRepresentation,
} from "../../types/crypto.types";
import { bytesToHex, bytesToText, bytesToBinary } from "../utils/bitOperations";

export type DesOperationName =
  | "Initial Permutation"
  | "Expansion"
  | "Substitution"
  | "Permutation"
  | "Round"
  | "Final Permutation";

export interface DesStepState {
  round: number;
  operation: DesOperationName;
  leftHex: string;
  rightHex: string;
  blockHex: string;
  roundKeyHex: string;
}

const IP = [58,50,42,34,26,18,10,2,60,52,44,36,28,20,12,4,62,54,46,38,30,22,14,6,64,56,48,40,32,24,16,8,57,49,41,33,25,17,9,1,59,51,43,35,27,19,11,3,61,53,45,37,29,21,13,5,63,55,47,39,31,23,15,7];
const FP = [40,8,48,16,56,24,64,32,39,7,47,15,55,23,63,31,38,6,46,14,54,22,62,30,37,5,45,13,53,21,61,29,36,4,44,12,52,20,60,28,35,3,43,11,51,19,59,27,34,2,42,10,50,18,58,26,33,1,41,9,49,17,57,25];
const E = [32,1,2,3,4,5,4,5,6,7,8,9,8,9,10,11,12,13,12,13,14,15,16,17,16,17,18,19,20,21,20,21,22,23,24,25,24,25,26,27,28,29,28,29,30,31,32,1];
const P = [16,7,20,21,29,12,28,17,1,15,23,26,5,18,31,10,2,8,24,14,32,27,3,9,19,13,30,6,22,11,4,25];
const PC1 = [57,49,41,33,25,17,9,1,58,50,42,34,26,18,10,2,59,51,43,35,27,19,11,3,60,52,44,36,63,55,47,39,31,23,15,7,62,54,46,38,30,22,14,6,61,53,45,37,29,21,13,5,28,20,12,4];
const PC2 = [14,17,11,24,1,5,3,28,15,6,21,10,23,19,12,4,26,8,16,7,27,20,13,2,41,52,31,37,47,55,30,40,51,45,33,48,44,49,39,56,34,53,46,42,50,36,29,32];
const SHIFTS = [1,1,2,2,2,2,2,2,1,2,2,2,2,2,2,1];

const S = [
  [14,4,13,1,2,15,11,8,3,10,6,12,5,9,0,7,0,15,7,4,14,2,13,1,10,6,12,11,9,5,3,8,4,1,14,8,13,6,2,11,15,12,9,7,3,10,5,0,15,12,8,2,4,9,1,7,5,11,3,14,10,0,6,13],
  [15,1,8,14,6,11,3,4,9,7,2,13,12,0,5,10,3,13,4,7,15,2,8,14,12,0,1,10,6,9,11,5,0,14,7,11,10,4,13,1,5,8,12,6,9,3,2,15,13,8,10,1,3,15,4,2,11,6,7,12,0,5,14,9],
  [10,0,9,14,6,3,15,5,1,13,12,7,11,4,2,8,13,7,0,9,3,4,6,10,2,8,5,14,12,11,15,1,13,6,4,9,8,15,3,0,11,1,2,12,5,10,14,7,1,10,13,0,6,9,8,7,4,15,14,3,11,5,2,12],
  [7,13,14,3,0,6,9,10,1,2,8,5,11,12,4,15,13,8,11,5,6,15,0,3,4,7,2,12,1,10,14,9,10,6,9,0,12,11,7,13,15,1,3,14,5,2,8,4,3,15,0,6,10,1,13,8,9,4,5,11,12,7,2,14],
  [2,12,4,1,7,10,11,6,8,5,3,15,13,0,14,9,14,11,2,12,4,7,13,1,5,0,15,10,3,9,8,6,4,2,1,11,10,13,7,8,15,9,12,5,6,3,0,14,11,8,12,7,1,14,2,13,6,15,0,9,10,4,5,3],
  [12,1,10,15,9,2,6,8,0,13,3,4,14,7,5,11,10,15,4,2,7,12,9,5,6,1,13,14,0,11,3,8,9,14,15,5,2,8,12,3,7,0,4,10,1,13,11,6,4,3,2,12,9,5,15,10,11,14,1,7,6,0,8,13],
  [4,11,2,14,15,0,8,13,3,12,9,7,5,10,6,1,13,0,11,7,4,9,1,10,14,3,5,12,2,15,8,6,1,4,11,13,12,3,7,14,10,15,6,8,0,5,9,2,6,11,13,8,1,4,10,7,9,5,0,15,14,2,3,12],
  [13,2,8,4,6,15,11,1,10,9,3,14,5,0,12,7,1,15,13,8,10,3,7,4,12,5,6,11,0,14,9,2,7,11,4,1,9,12,14,2,0,6,10,13,15,3,5,8,2,1,14,7,4,10,8,13,15,12,9,0,3,5,6,11],
];

function assertExact8Bytes(bytes: Uint8Array, label: string): void {
  if (bytes.length !== 8) {
    throw new Error(`${label} pentru DES trebuie să aibă exact 8 octeți (primit: ${bytes.length}).`);
  }
}

function bytesToBigInt(bytes: Uint8Array): bigint {
  let value = 0n;
  for (const byte of bytes) value = (value << 8n) | BigInt(byte);
  return value;
}

function bigIntToBytes(value: bigint, length: number): Uint8Array {
  const out = new Uint8Array(length);
  for (let i = length - 1; i >= 0; i--) {
    out[i] = Number(value & 0xffn);
    value >>= 8n;
  }
  return out;
}

function getBit(value: bigint, position: number): bigint {
  return (value >> BigInt(position - 1)) & 1n;
}

function permute(value: bigint, table: number[], inputBits: number): bigint {
  let out = 0n;
  for (const position of table) {
    if (position <= inputBits) {
      out = (out << 1n) | getBit(value, position);
    }
  }
  return out;
}

function rotateLeft28(value: bigint, shift: number): bigint {
  const mask = (1n << 28n) - 1n;
  return ((value << BigInt(shift)) | (value >> BigInt(28 - shift))) & mask;
}

function expandBlock(block: bigint): bigint {
  let out = 0n;
  for (const position of E) out = (out << 1n) | getBit(block, position);
  return out;
}

function generateSubkeys(keyBytes: Uint8Array): bigint[] {
  const key = bytesToBigInt(keyBytes);
  const compressed = permute(key, PC1, 64);
  let left = (compressed >> 28n) & ((1n << 28n) - 1n);
  let right = compressed & ((1n << 28n) - 1n);
  const subkeys: bigint[] = [];

  for (const shift of SHIFTS) {
    left = rotateLeft28(left, shift);
    right = rotateLeft28(right, shift);
    subkeys.push(permute((left << 28n) | right, PC2, 56));
  }
  return subkeys;
}

function substitute(value: bigint): bigint {
  let out = 0n;
  for (let box = 0; box < 8; box++) {
    const offset = 42 - box * 6;
    const chunk = Number((value >> BigInt(offset)) & 0x3fn);
    const row = ((chunk & 32) >> 4) | (chunk & 1);
    const column = (chunk >> 1) & 15;
    out = (out << 4n) | BigInt(S[box][row * 16 + column]);
  }
  return out;
}

function desRound(right: bigint, subkey: bigint): bigint {
  const expanded = expandBlock(right);
  const substituted = substitute(expanded ^ subkey);
  return permute(substituted, P, 32);
}

function toRepresentation(bytes: Uint8Array): DataRepresentation {
  return { text: bytesToText(bytes), hex: bytesToHex(bytes), binary: bytesToBinary(bytes) };
}

export function runDesBlock(
  block: Uint8Array,
  key: Uint8Array,
  mode: "encrypt" | "decrypt" = "encrypt",
): AlgorithmResult<DesStepState, Uint8Array> {
  assertExact8Bytes(block, "Blocul de date");
  assertExact8Bytes(key, "Cheia");

  const subkeys = generateSubkeys(key);
  const steps: CryptoStep<DesStepState>[] = [];
  let stepCounter = 0;
  let previousBytes: Uint8Array = new Uint8Array(block);

  let state = permute(bytesToBigInt(block), IP, 64);
  let left = (state >> 32n) & 0xffffffffn;
  let right = state & 0xffffffffn;
  previousBytes = bigIntToBytes(state, 8);

  steps.push({
    stepNumber: stepCounter++,
    title: "Permutare inițială",
    description: "Blocul este rearanjat conform permutării inițiale IP.",
    state: {
      round: 0,
      operation: "Initial Permutation",
      leftHex: left.toString(16).padStart(8, "0"),
      rightHex: right.toString(16).padStart(8, "0"),
      blockHex: bytesToHex(previousBytes),
      roundKeyHex: "0",
    },
    representation: toRepresentation(previousBytes),
    changedBitIndices: [],
  });

  const pushStep = (round: number, operation: DesOperationName, description: string, roundKey: bigint) => {
    const state64 = (left << 32n) | right;
    const currentBytes = bigIntToBytes(state64, 8);
    const differingBits: number[] = [];
    for (let i = 0; i < 8; i++) {
      const diff = previousBytes[i] ^ currentBytes[i];
      for (let bit = 0; bit < 8; bit++) {
        if ((diff & (1 << (7 - bit))) !== 0) differingBits.push(i * 8 + bit);
      }
    }
    steps.push({
      stepNumber: stepCounter++,
      title: `Runda ${round} — ${operation}`,
      description,
      state: {
        round,
        operation,
        leftHex: left.toString(16).padStart(8, "0"),
        rightHex: right.toString(16).padStart(8, "0"),
        blockHex: bytesToHex(currentBytes),
        roundKeyHex: roundKey.toString(16).padStart(12, "0"),
      },
      representation: toRepresentation(currentBytes),
      changedBitIndices: differingBits,
    });
    previousBytes = currentBytes;
  };

  const schedule = mode === "encrypt" ? subkeys : [...subkeys].reverse();
  for (let i = 0; i < 16; i++) {
    const oldLeft = left;
    left = right;
    right = oldLeft ^ desRound(right, schedule[i]);
    pushStep(i + 1, "Round", `Runda Feistel ${i + 1}.`, schedule[i]);
  }

  const preoutput = (right << 32n) | left;
  const finalOutput = bigIntToBytes(permute(preoutput, FP, 64), 8);
  steps.push({
    stepNumber: stepCounter++,
    title: "Permutare finală",
    description: "Se aplică permutarea finală inversă permutării inițiale.",
    state: {
      round: mode === "encrypt" ? 16 : 0,
      operation: "Final Permutation",
      leftHex: right.toString(16).padStart(8, "0"),
      rightHex: left.toString(16).padStart(8, "0"),
      blockHex: bytesToHex(finalOutput),
      roundKeyHex: "0",
    },
    representation: toRepresentation(finalOutput),
    changedBitIndices: [],
  });

  return {
    algorithm: "DES (Single Block)",
    steps,
    finalOutput,
    metadata: {
      mode,
      blockSizeBytes: 8,
      keySizeBits: 64,
      rounds: 16,
      finalHex: bytesToHex(finalOutput),
      totalSteps: steps.length,
    },
  };
}
