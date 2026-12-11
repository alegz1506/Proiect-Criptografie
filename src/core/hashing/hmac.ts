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
import { runSha256 } from "./sha256";

export interface HmacStepState {
  stage:
    | "Key Normalization"
    | "Inner Hash (ipad || message)"
    | "Outer Hash (opad || innerHash)";
  normalizedKeyHex: string;
  innerHashHex: string;
  hmacHex: string;
}

const HMAC_BLOCK_SIZE = 64; // 512 biți, identic cu blocul SHA-256
const IPAD_BYTE = 0x36;
const OPAD_BYTE = 0x5c;

function normalizeKey(key: Uint8Array): Uint8Array {
  const normalized = new Uint8Array(HMAC_BLOCK_SIZE);

  if (key.length > HMAC_BLOCK_SIZE) {
    const hashedKey = runSha256(key).finalOutput;
    normalized.set(hashedKey, 0);
  } else {
    normalized.set(key, 0);
  }

  return normalized;
}

function xorWithConstant(block: Uint8Array, padByte: number): Uint8Array {
  const out = new Uint8Array(block.length);
  for (let i = 0; i < block.length; i++) {
    out[i] = (block[i] ^ padByte) & 0xff;
  }
  return out;
}

function concatBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

function toHmacRepresentation(bytes: Uint8Array): DataRepresentation {
  return {
    text: bytesToText(bytes),
    hex: bytesToHex(bytes),
    binary: bytesToBinary(bytes),
  };
}

export function runHmacSha256(
  message: Uint8Array,
  key: Uint8Array,
): AlgorithmResult<HmacStepState, Uint8Array> {
  const steps: CryptoStep<HmacStepState>[] = [];
  let stepCounter = 0;

  const keyBlock = normalizeKey(key);
  const keyBlockHex = bytesToHex(keyBlock);

  steps.push({
    stepNumber: stepCounter++,
    title: "Pasul 1 — Normalizarea Cheii (64 octeți)",
    description:
      key.length > HMAC_BLOCK_SIZE
        ? "Cheia a depășit 64 de octeți și a fost redusă prin SHA-256 + padding cu 0x00."
        : "Cheia a fost completată la dreapta cu 0x00 până la 64 de octeți (512 biți).",
    state: {
      stage: "Key Normalization",
      normalizedKeyHex: keyBlockHex,
      innerHashHex: "",
      hmacHex: "",
    },
    representation: toHmacRepresentation(keyBlock),
    changedBitIndices: [],
  });

  const ipad = xorWithConstant(keyBlock, IPAD_BYTE);
  const innerInput = concatBytes(ipad, message);
  const innerDigest = runSha256(innerInput).finalOutput;
  const innerHashHex = bytesToHex(innerDigest);

  steps.push({
    stepNumber: stepCounter++,
    title: "Pasul 2 — Hash Interior SHA-256(ipad || mesaj)",
    description:
      "Se aplică XOR cu 0x36 pe cheia de 64 de octeți, se concatenează mesajul și se rulează SHA-256.",
    state: {
      stage: "Inner Hash (ipad || message)",
      normalizedKeyHex: keyBlockHex,
      innerHashHex,
      hmacHex: "",
    },
    representation: toHmacRepresentation(innerDigest),
    changedBitIndices: getDifferingBitIndices(
      keyBlock.slice(0, innerDigest.length),
      innerDigest,
    ),
  });

  const opad = xorWithConstant(keyBlock, OPAD_BYTE);
  const outerInput = concatBytes(opad, innerDigest);
  const finalHmac = runSha256(outerInput).finalOutput;
  const hmacHex = bytesToHex(finalHmac);

  steps.push({
    stepNumber: stepCounter++,
    title: "Pasul 3 — Hash Exterior SHA-256(opad || innerHash)",
    description:
      "Se aplică XOR cu 0x5c pe cheia de 64 de octeți, se concatenează hash-ul interior și se obține HMAC-SHA256.",
    state: {
      stage: "Outer Hash (opad || innerHash)",
      normalizedKeyHex: keyBlockHex,
      innerHashHex,
      hmacHex,
    },
    representation: toHmacRepresentation(finalHmac),
    changedBitIndices: getDifferingBitIndices(innerDigest, finalHmac),
  });

  return {
    algorithm: "HMAC-SHA256",
    steps,
    finalOutput: finalHmac,
    metadata: {
      hashAlgorithm: "SHA-256",
      digestBits: 256,
      digestBytes: 32,
      blockSizeBytes: HMAC_BLOCK_SIZE,
      keyLengthInputBytes: key.length,
      hmacHex,
      totalSteps: steps.length,
    },
  };
}

export function verifyHmacSha256(
  message: Uint8Array,
  key: Uint8Array,
  expectedMac: Uint8Array,
): boolean {
  const computed = runHmacSha256(message, key).finalOutput;
  if (computed.length !== expectedMac.length) {
    return false;
  }

  // Comparație în timp constant (fără scurtcircuitare la primul octet diferit)
  let diff = 0;
  for (let i = 0; i < computed.length; i++) {
    diff |= computed[i] ^ expectedMac[i];
  }
  return diff === 0;
}
