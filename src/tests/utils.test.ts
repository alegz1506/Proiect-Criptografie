import {
  bytesToBinary,
  bytesToHex,
  bytesToText,
  getDifferingBitIndices,
} from "../core/utils/bitOperations";
import { getRandomBytes } from "../core/utils/entropyCollector";
import { benchmarkFunction } from "../core/utils/benchmark";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runUtilsTests(): void {
  const encoder = new TextEncoder();
  const sample = encoder.encode("AB"); // 0x41 ('A'), 0x42 ('B')

  assertTrue(bytesToHex(sample) === "4142", 'bytesToHex encodes "AB" as 4142');
  assertTrue(bytesToText(sample) === "AB", 'bytesToText decodes 4142 as "AB"');
  assertTrue(
    bytesToBinary(sample).length > 0,
    "bytesToBinary produces binary string",
  );

  const a = new Uint8Array([0b1000_0000]); // bit 0 set
  const b = new Uint8Array([0b0000_0000]); // bit 0 clear
  const diffs = getDifferingBitIndices(a, b);
  assertTrue(
    diffs.length === 1 && diffs[0] === 0,
    "getDifferingBitIndices detects single bit flip at index 0",
  );

  const rand1 = getRandomBytes(32);
  const rand2 = getRandomBytes(32);
  assertTrue(
    rand1.length === 32 && rand2.length === 32,
    "getRandomBytes returns requested byte length",
  );
  assertTrue(
    bytesToHex(rand1) !== bytesToHex(rand2),
    "getRandomBytes produces distinct samples",
  );

  const bench = benchmarkFunction(
    "Bit diff check",
    () => getDifferingBitIndices(a, b),
    {
      iterations: 50,
      payloadBytes: 1,
    },
  );
  assertTrue(
    bench.iterations === 50 && bench.avgMs >= 0,
    "benchmarkFunction records timing metrics",
  );

  console.log("\nTestele pentru utilitarele din src/core/utils/ au trecut!");
}

runUtilsTests();
