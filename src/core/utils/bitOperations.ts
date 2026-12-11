import type { DataRepresentation } from "../../types/crypto.types";

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function hexToBytes(hex: string): Uint8Array {
  const cleaned = hex.replace(/\s+/g, "").toLowerCase();
  if (cleaned.length % 2 !== 0 || !/^[0-9a-f]*$/.test(cleaned)) {
    throw new Error("Șirul hexazecimal este invalid.");
  }
  const out = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function textToBytes(text: string): Uint8Array {
  return textEncoder.encode(text);
}

export function bytesToText(bytes: Uint8Array): string {
  return textDecoder.decode(bytes);
}

export function bytesToBinary(bytes: Uint8Array, separator = " "): string {
  return Array.from(bytes, (b) => b.toString(2).padStart(8, "0")).join(
    separator,
  );
}

export function binaryToBytes(binary: string): Uint8Array {
  const cleaned = binary.replace(/[^01]/g, "");
  if (cleaned.length % 8 !== 0) {
    throw new Error("Șirul binar trebuie să conțină multipli de 8 biți.");
  }
  const out = new Uint8Array(cleaned.length / 8);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(cleaned.slice(i * 8, i * 8 + 8), 2);
  }
  return out;
}

export function toDataRepresentation(bytes: Uint8Array): DataRepresentation {
  return {
    text: bytesToText(bytes),
    hex: bytesToHex(bytes),
    binary: bytesToBinary(bytes),
  };
}

export function xorBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
  const len = Math.min(a.length, b.length);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = a[i] ^ b[i];
  }
  return out;
}

// Rotație la stânga pe un cuvânt de 32 de biți (utilă în SHA-256 / MD5)
export function rotl32(value: number, bits: number): number {
  const n = bits & 31;
  return ((value << n) | (value >>> (32 - n))) >>> 0;
}

// Rotație la dreapta pe un cuvânt de 32 de biți (utilă în SHA-256)
export function rotr32(value: number, bits: number): number {
  const n = bits & 31;
  return ((value >>> n) | (value << (32 - n))) >>> 0;
}

export const rotateLeft32 = rotl32;
export const rotateRight32 = rotr32;

// Returnează indecșii biților (de la 0 la totalBits - 1) care diferă între două array-uri de octeți
export function getDifferingBitIndices(a: Uint8Array, b: Uint8Array): number[] {
  const len = Math.max(a.length, b.length);
  const indices: number[] = [];

  for (let byteIndex = 0; byteIndex < len; byteIndex++) {
    const byteA = a[byteIndex] ?? 0;
    const byteB = b[byteIndex] ?? 0;
    const diff = byteA ^ byteB;

    if (diff !== 0) {
      for (let bit = 0; bit < 8; bit++) {
        const mask = 1 << (7 - bit);
        if ((diff & mask) !== 0) {
          indices.push(byteIndex * 8 + bit);
        }
      }
    }
  }

  return indices;
}
