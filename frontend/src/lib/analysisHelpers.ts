import {
  bruteForceCaesar,
  cryptoService,
  type CaesarCandidate,
  type FrequencyAnalysisOutput,
} from "./cryptoClient";
import { calculateChiSquaredScore } from "../../../src/core/classical/frequencyAnalysis";

export interface RankedCaesarCandidate extends CaesarCandidate {
  chiSquared: number;
  topLetters: Array<{ char: string; percentage: number }>;
}

export interface SymmetricRoundtripReport {
  algorithm: "AES-128" | "DES";
  blockBytes: number;
  keyBytes: number;
  encryptSteps: number;
  decryptSteps: number;
  cipherHex: string;
  decryptedHex: string;
  roundtripMatches: boolean;
}

export interface RouteCatalogEntry {
  id: string;
  title: string;
  group: "classical" | "analysis" | "symmetric";
  route: string;
  blockOrInputUnit: "text" | "16-byte-block" | "8-byte-block";
}

export const CLASSICAL_AND_SYMMETRIC_CATALOG: RouteCatalogEntry[] = [
  { id: "caesar", title: "Caesar Cipher", group: "classical", route: "/classical", blockOrInputUnit: "text" },
  { id: "vigenere", title: "Vigenère Cipher", group: "classical", route: "/classical", blockOrInputUnit: "text" },
  { id: "playfair", title: "Playfair Cipher", group: "classical", route: "/classical", blockOrInputUnit: "text" },
  { id: "enigma", title: "Enigma (3-Rotor)", group: "classical", route: "/classical", blockOrInputUnit: "text" },
  { id: "frequency-analysis", title: "Frequency & Brute Force", group: "analysis", route: "/classical/analysis", blockOrInputUnit: "text" },
  { id: "aes-128", title: "AES-128 Single Block", group: "symmetric", route: "/symmetric", blockOrInputUnit: "16-byte-block" },
  { id: "des", title: "DES Single Block", group: "symmetric", route: "/symmetric", blockOrInputUnit: "8-byte-block" },
];

export function rankCaesarCandidates(ciphertext: string): RankedCaesarCandidate[] {
  const analysis: FrequencyAnalysisOutput =
    cryptoService.classical.frequencyAnalysis(ciphertext).finalOutput;

  const topLetters = analysis.entries.slice(0, 5).map(({ char, percentage }) => ({
    char,
    percentage,
  }));

  return bruteForceCaesar(ciphertext)
    .map((candidate) => ({
      ...candidate,
      chiSquared: calculateChiSquaredScore(candidate.decryptedText),
      topLetters,
    }))
    .sort((a, b) => a.chiSquared - b.chiSquared || a.shift - b.shift);
}

function assertByteLength(bytes: Uint8Array, expected: number, label: string): void {
  if (bytes.length !== expected) {
    throw new Error(`${label} trebuie să aibă exact ${expected} octeți (primit: ${bytes.length}).`);
  }
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function verifyAes128Roundtrip(
  block: Uint8Array,
  key: Uint8Array,
): SymmetricRoundtripReport {
  assertByteLength(block, 16, "Blocul AES-128");
  assertByteLength(key, 16, "Cheia AES-128");

  const enc = cryptoService.symmetric.aes128Block(block, key, "encrypt");
  const dec = cryptoService.symmetric.aes128Block(enc.result.finalOutput, key, "decrypt");

  return {
    algorithm: "AES-128",
    blockBytes: block.length,
    keyBytes: key.length,
    encryptSteps: enc.result.steps.length,
    decryptSteps: dec.result.steps.length,
    cipherHex: enc.outputRepresentation.hex,
    decryptedHex: dec.outputRepresentation.hex,
    roundtripMatches: bytesEqual(block, dec.result.finalOutput),
  };
}

export function verifyDesRoundtrip(
  block: Uint8Array,
  key: Uint8Array,
): SymmetricRoundtripReport {
  assertByteLength(block, 8, "Blocul DES");
  assertByteLength(key, 8, "Cheia DES");

  const enc = cryptoService.symmetric.desBlock(block, key, "encrypt");
  const dec = cryptoService.symmetric.desBlock(enc.result.finalOutput, key, "decrypt");

  return {
    algorithm: "DES",
    blockBytes: block.length,
    keyBytes: key.length,
    encryptSteps: enc.result.steps.length,
    decryptSteps: dec.result.steps.length,
    cipherHex: enc.outputRepresentation.hex,
    decryptedHex: dec.outputRepresentation.hex,
    roundtripMatches: bytesEqual(block, dec.result.finalOutput),
  };
}