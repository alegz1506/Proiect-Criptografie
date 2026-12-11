import {
  xorBytes,
  rotateLeft32,
  rotateRight32,
} from "../core/utils/bitOperations";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runBitOpsExtendedTests(): void {
  // 1. Rotații pe 32 de biți
  const word = 0x12345678;
  const left7 = rotateLeft32(word, 7);
  const backRight7 = rotateRight32(left7, 7);
  assertTrue(
    backRight7 >>> 0 === word >>> 0,
    "rotateRight32 reverses rotateLeft32 by 7 bits",
  );

  const right13 = rotateRight32(word, 13);
  const backLeft13 = rotateLeft32(right13, 13);
  assertTrue(
    backLeft13 >>> 0 === word >>> 0,
    "rotateLeft32 reverses rotateRight32 by 13 bits",
  );

  // 2. XOR involutiv pe octeți
  const data = new Uint8Array([0x0f, 0xaa, 0x55, 0xff]);
  const mask = new Uint8Array([0x33, 0x77, 0x99, 0x11]);
  const xoredOnce = xorBytes(data, mask);
  const xoredTwice = xorBytes(xoredOnce, mask);
  assertTrue(
    xoredTwice.length === data.length &&
      xoredTwice.every((v, idx) => v === data[idx]),
    "xorBytes applied twice with the same mask restores original bytes",
  );

  console.log("\nTestele extinse pentru operațiile pe biți au trecut!");
}

runBitOpsExtendedTests();
