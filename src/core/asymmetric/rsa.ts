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
import { getRandomBytes } from "../utils/entropyCollector";

export interface RsaKeyPair {
  publicKey: {
    n: bigint;
    e: bigint;
  };
  privateKey: {
    n: bigint;
    d: bigint;
    p?: bigint;
    q?: bigint;
    phi?: bigint;
  };
}

export interface RsaStepState {
  stage: "Input Validation" | "Modular Exponentiation" | "Result Encoding";
  modulusHex: string;
  exponentHex: string;
  valueHex: string;
}

export function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function modInverseBigInt(a: bigint, m: bigint): bigint {
  let m0 = m;
  let x0 = 0n;
  let x1 = 1n;
  let num = ((a % m) + m) % m;

  if (m === 1n) {
    return 0n;
  }

  while (num > 1n) {
    const q = num / m;
    const t = m;
    m = num % m;
    num = t;

    const prevX0 = x0;
    x0 = x1 - q * x0;
    x1 = prevX0;
  }

  if (x1 < 0n) {
    x1 += m0;
  }
  return x1;
}

export function modPowBigInt(
  base: bigint,
  exponent: bigint,
  modulus: bigint,
): bigint {
  if (modulus === 1n) {
    return 0n;
  }
  let result = 1n;
  let b = ((base % modulus) + modulus) % modulus;
  let e = exponent;

  while (e > 0n) {
    if ((e & 1n) === 1n) {
      result = (result * b) % modulus;
    }
    e >>= 1n;
    b = (b * b) % modulus;
  }

  return result;
}

function isProbablePrimeBigInt(n: bigint, rounds = 12): boolean {
  if (n < 2n) return false;
  const smallPrimes = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
  for (const sp of smallPrimes) {
    if (n === sp) return true;
    if (n % sp === 0n) return false;
  }

  let d = n - 1n;
  let s = 0n;
  while ((d & 1n) === 0n) {
    d >>= 1n;
    s += 1n;
  }

  for (let i = 0; i < rounds; i++) {
    const randByte = getRandomBytes(1)[0];
    const a = 2n + (BigInt(randByte) % (n - 3n));
    let x = modPowBigInt(a, d, n);
    if (x === 1n || x === n - 1n) continue;

    let composite = true;
    for (let r = 1n; r < s; r++) {
      x = modPowBigInt(x, 2n, n);
      if (x === n - 1n) {
        composite = false;
        break;
      }
    }
    if (composite) return false;
  }

  return true;
}

function randomOddBigIntWithBits(bits: number): bigint {
  const byteLen = Math.max(2, Math.ceil(bits / 8));
  const buf = getRandomBytes(byteLen);
  let val = 0n;
  for (let i = 0; i < buf.length; i++) {
    val = (val << 8n) | BigInt(buf[i]);
  }
  const mask = (1n << BigInt(bits)) - 1n;
  val &= mask;
  val |= 1n << BigInt(bits - 1);
  val |= 1n;
  return val;
}

function generatePrimeBigInt(bits: number): bigint {
  let candidate = randomOddBigIntWithBits(bits);
  while (!isProbablePrimeBigInt(candidate)) {
    candidate += 2n;
  }
  return candidate;
}

export function generateRsaKeyPair(
  modulusBits = 512,
  e: bigint = 65537n,
): RsaKeyPair {
  if (modulusBits < 64) {
    throw new Error(
      "Lungimea modulului RSA trebuie să fie de cel puțin 64 de biți.",
    );
  }

  const primeBits = Math.floor(modulusBits / 2);
  let p = generatePrimeBigInt(primeBits);
  let q = generatePrimeBigInt(modulusBits - primeBits);

  while (p === q) {
    q = generatePrimeBigInt(modulusBits - primeBits);
  }

  let n = p * q;
  let phi = (p - 1n) * (q - 1n);

  while (gcdBigInt(e, phi) !== 1n) {
    q = generatePrimeBigInt(modulusBits - primeBits);
    while (p === q) {
      q = generatePrimeBigInt(modulusBits - primeBits);
    }
    n = p * q;
    phi = (p - 1n) * (q - 1n);
  }

  const d = modInverseBigInt(e, phi);

  return {
    publicKey: { n, e },
    privateKey: { n, d, p, q, phi },
  };
}

export function bigIntToBytes(value: bigint): Uint8Array {
  if (value <= 0n) {
    return new Uint8Array([0]);
  }
  const hex = value.toString(16);
  const evenHex = hex.length % 2 === 0 ? hex : "0" + hex;
  const out = new Uint8Array(evenHex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(evenHex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToBigInt(bytes: Uint8Array): bigint {
  let val = 0n;
  for (let i = 0; i < bytes.length; i++) {
    val = (val << 8n) | BigInt(bytes[i]);
  }
  return val;
}

function toRsaRepresentation(bytes: Uint8Array): DataRepresentation {
  return {
    text: bytesToText(bytes),
    hex: bytesToHex(bytes),
    binary: bytesToBinary(bytes),
  };
}

export function runRsaEncrypt(
  messageBytes: Uint8Array,
  publicKey: { n: bigint; e: bigint },
): AlgorithmResult<RsaStepState, Uint8Array> {
  const m = bytesToBigInt(messageBytes);
  if (m >= publicKey.n) {
    throw new Error(
      "Valoarea numerică a mesajului este mai mare sau egală cu modulul RSA n.",
    );
  }

  const steps: CryptoStep<RsaStepState>[] = [];
  let stepCounter = 0;

  steps.push({
    stepNumber: stepCounter++,
    title: "Pasul 1 — Conversie Mesaj la Întreg (m < n)",
    description:
      "Octeții mesajului sunt convertiți într-un număr întreg mare m și validați față de modulul n.",
    state: {
      stage: "Input Validation",
      modulusHex: publicKey.n.toString(16),
      exponentHex: publicKey.e.toString(16),
      valueHex: m.toString(16),
    },
    representation: toRsaRepresentation(messageBytes),
    changedBitIndices: [],
  });

  const c = modPowBigInt(m, publicKey.e, publicKey.n);
  const cipherBytes = bigIntToBytes(c);

  steps.push({
    stepNumber: stepCounter++,
    title: "Pasul 2 — Exponențiere Modulară c = m^e mod n",
    description:
      "Se aplică cheia publică (e, n) prin exponențiere modulară binară.",
    state: {
      stage: "Modular Exponentiation",
      modulusHex: publicKey.n.toString(16),
      exponentHex: publicKey.e.toString(16),
      valueHex: c.toString(16),
    },
    representation: toRsaRepresentation(cipherBytes),
    changedBitIndices: getDifferingBitIndices(messageBytes, cipherBytes),
  });

  return {
    algorithm: "RSA Encrypt",
    steps,
    finalOutput: cipherBytes,
    metadata: {
      modulusBits: publicKey.n.toString(2).length,
      publicExponent: publicKey.e.toString(),
      ciphertextHex: bytesToHex(cipherBytes),
      totalSteps: steps.length,
    },
  };
}

export function runRsaDecrypt(
  cipherBytes: Uint8Array,
  privateKey: { n: bigint; d: bigint },
): AlgorithmResult<RsaStepState, Uint8Array> {
  const c = bytesToBigInt(cipherBytes);
  if (c >= privateKey.n) {
    throw new Error(
      "Valoarea numerică a criptogramei este mai mare sau egală cu modulul RSA n.",
    );
  }

  const steps: CryptoStep<RsaStepState>[] = [];
  let stepCounter = 0;

  steps.push({
    stepNumber: stepCounter++,
    title: "Pasul 1 — Validare Criptogramă (c < n)",
    description:
      "Criptograma este convertită în întregul c și verificată față de modulul n.",
    state: {
      stage: "Input Validation",
      modulusHex: privateKey.n.toString(16),
      exponentHex: privateKey.d.toString(16),
      valueHex: c.toString(16),
    },
    representation: toRsaRepresentation(cipherBytes),
    changedBitIndices: [],
  });

  const m = modPowBigInt(c, privateKey.d, privateKey.n);
  const plainBytes = bigIntToBytes(m);

  steps.push({
    stepNumber: stepCounter++,
    title: "Pasul 2 — Exponențiere Modulară m = c^d mod n",
    description:
      "Se aplică exponentul privat d modulo n pentru a recupera mesajul.",
    state: {
      stage: "Modular Exponentiation",
      modulusHex: privateKey.n.toString(16),
      exponentHex: privateKey.d.toString(16),
      valueHex: m.toString(16),
    },
    representation: toRsaRepresentation(plainBytes),
    changedBitIndices: getDifferingBitIndices(cipherBytes, plainBytes),
  });

  return {
    algorithm: "RSA Decrypt",
    steps,
    finalOutput: plainBytes,
    metadata: {
      modulusBits: privateKey.n.toString(2).length,
      plaintextHex: bytesToHex(plainBytes),
      plaintextText: bytesToText(plainBytes),
      totalSteps: steps.length,
    },
  };
}
