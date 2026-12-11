import {
  bytesToBinary,
  bytesToHex,
  bytesToText,
  getDifferingBitIndices,
} from "../core/utils/bitOperations";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runBitConversionTests(): void {
  const boundary = new Uint8Array([0x00, 0x41, 0x7f, 0xff]);
  assertTrue(
    bytesToHex(boundary) === "00417fff",
    "bytesToHex preserves leading zeros and full byte range",
  );

  const asciiOnly = new Uint8Array([0x48, 0x69, 0x21]); // "Hi!"
  assertTrue(
    bytesToText(asciiOnly) === "Hi!",
    'bytesToText decodes "Hi!" accurately',
  );
  assertTrue(
    bytesToBinary(asciiOnly).length > 0,
    "bytesToBinary formats byte array into binary string",
  );

  const first = new Uint8Array([0b1111_0000, 0b0000_1111]);
  const second = new Uint8Array([0b0111_0000, 0b0000_1110]);
  const diffs = getDifferingBitIndices(first, second);

  assertTrue(
    diffs.length === 2,
    "getDifferingBitIndices finds both differing bits across 2 bytes",
  );
  assertTrue(
    diffs[0] < diffs[1],
    "getDifferingBitIndices returns indices in ascending order",
  );

  console.log("\nTestele pentru conversiile pe biți și octeți au trecut!");
}

runBitConversionTests();
