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
} from "../utils/bitOperations";

export interface Sha256StepState {
  blockIndex: number;
  stage:
    | "Padding & Parsing"
    | "Message Schedule (W)"
    | "Compression Rounds"
    | "Final Digest";
  workingVarsHex: string[]; // [a, b, c, d, e, f, g, h]
  hashStateHex: string[]; // [H0..H7]
  digestHex: string;
}

const INITIAL_HASH_H0_H7: number[] = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
  0x1f83d9ab, 0x5be0cd19,
];

const ROUND_CONSTANTS_K: number[] = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotr32(x: number, n: number): number {
  return ((x >>> n) | (x << (32 - n))) >>> 0;
}

function uint32ToHex(val: number): string {
  return (val >>> 0).toString(16).padStart(8, "0");
}

function wordsToBytes(words: number[]): Uint8Array {
  const out = new Uint8Array(words.length * 4);
  for (let i = 0; i < words.length; i++) {
    const w = words[i] >>> 0;
    out[i * 4] = (w >>> 24) & 0xff;
    out[i * 4 + 1] = (w >>> 16) & 0xff;
    out[i * 4 + 2] = (w >>> 8) & 0xff;
    out[i * 4 + 3] = w & 0xff;
  }
  return out;
}

/**
 * Padding FIPS 180-4 pentru SHA-256:
 * adaugă 0x80, zerouri până la lungime ≡ 56 (mod 64), apoi lungimea în biți pe 64 de biți (big-endian).
 */
export function padSha256Message(message: Uint8Array): Uint8Array {
  const bitLen = BigInt(message.length) * 8n;
  const withOneBitLen = message.length + 1;
  const mod = withOneBitLen % 64;
  const zeroPadLen = mod <= 56 ? 56 - mod : 64 + (56 - mod);
  const totalLen = withOneBitLen + zeroPadLen + 8;

  const padded = new Uint8Array(totalLen);
  padded.set(message, 0);
  padded[message.length] = 0x80;

  // Ultimele 8 bytes (64 biți) reprezintă lungimea originală în biți, big-endian
  const view = new DataView(
    padded.buffer,
    padded.byteOffset,
    padded.byteLength,
  );
  view.setBigUint64(totalLen - 8, bitLen, false);

  return padded;
}

function toShaRepresentation(bytes: Uint8Array): DataRepresentation {
  return {
    text: bytesToText(bytes),
    hex: bytesToHex(bytes),
    binary: bytesToBinary(bytes),
  };
}

export function runSha256(
  message: Uint8Array,
): AlgorithmResult<Sha256StepState, Uint8Array> {
  const padded = padSha256Message(message);
  const numBlocks = padded.length / 64;

  const h = [...INITIAL_HASH_H0_H7];
  const steps: CryptoStep<Sha256StepState>[] = [];
  let previousDigestBytes = wordsToBytes(h);
  let stepCounter = 0;

  steps.push({
    stepNumber: stepCounter++,
    title: "Padding & Inițializare H0..H7",
    description: `Mesaj extins la ${padded.length} octeți (${numBlocks} bloc(uri) de 512 biți) conform FIPS 180-4.`,
    state: {
      blockIndex: -1,
      stage: "Padding & Parsing",
      workingVarsHex: h.map(uint32ToHex),
      hashStateHex: h.map(uint32ToHex),
      digestHex: bytesToHex(previousDigestBytes),
    },
    representation: toShaRepresentation(previousDigestBytes),
    changedBitIndices: [],
  });

  for (let blockIdx = 0; blockIdx < numBlocks; blockIdx++) {
    const blockStart = blockIdx * 64;
    const w = new Array<number>(64).fill(0);

    for (let t = 0; t < 16; t++) {
      const offset = blockStart + t * 4;
      w[t] =
        ((padded[offset] << 24) |
          (padded[offset + 1] << 16) |
          (padded[offset + 2] << 8) |
          padded[offset + 3]) >>>
        0;
    }

    for (let t = 16; t < 64; t++) {
      const s0 =
        (rotr32(w[t - 15], 7) ^ rotr32(w[t - 15], 18) ^ (w[t - 15] >>> 3)) >>>
        0;
      const s1 =
        (rotr32(w[t - 2], 17) ^ rotr32(w[t - 2], 19) ^ (w[t - 2] >>> 10)) >>> 0;
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, hh] = h;

    for (let t = 0; t < 64; t++) {
      const S1 = (rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25)) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const temp1 = (hh + S1 + ch + ROUND_CONSTANTS_K[t] + w[t]) >>> 0;

      const S0 = (rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;

    const currentDigestBytes = wordsToBytes(h);
    const changedBitIndices = getDifferingBitIndices(
      previousDigestBytes,
      currentDigestBytes,
    );

    steps.push({
      stepNumber: stepCounter++,
      title: `Blocul ${blockIdx + 1}/${numBlocks} — 64 Runde de Compresie`,
      description:
        "S-au executat 64 de runde pe W[0..63] și s-a actualizat starea H0..H7.",
      state: {
        blockIndex: blockIdx,
        stage: "Compression Rounds",
        workingVarsHex: [a, b, c, d, e, f, g, hh].map(uint32ToHex),
        hashStateHex: h.map(uint32ToHex),
        digestHex: bytesToHex(currentDigestBytes),
      },
      representation: toShaRepresentation(currentDigestBytes),
      changedBitIndices,
    });

    previousDigestBytes = currentDigestBytes;
  }

  const finalDigest = wordsToBytes(h);
  const digestHex = bytesToHex(finalDigest);

  steps.push({
    stepNumber: stepCounter++,
    title: "Digest Final SHA-256 (256 biți)",
    description:
      "Concatenarea cuvintelor finale H0..H7 formează hash-ul de 32 de octeți (64 caractere hex).",
    state: {
      blockIndex: numBlocks - 1,
      stage: "Final Digest",
      workingVarsHex: h.map(uint32ToHex),
      hashStateHex: h.map(uint32ToHex),
      digestHex,
    },
    representation: toShaRepresentation(finalDigest),
    changedBitIndices: [],
  });

  return {
    algorithm: "SHA-256",
    steps,
    finalOutput: finalDigest,
    metadata: {
      digestBits: 256,
      digestBytes: 32,
      paddedLengthBytes: padded.length,
      blocksProcessed: numBlocks,
      digestHex,
      totalSteps: steps.length,
    },
  };
}
