import {
  pkcs7Pad,
  pkcs7Unpad,
  runBlockCipherCbc,
  runAes128Block,
  runDesBlock,
  bytesToBinary,
  bytesToHex,
  bytesToText,
} from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function assertThrows(fn: () => void, label: string): void {
  let threw = false;
  try {
    fn();
  } catch {
    threw = true;
  }
  assertTrue(threw, label);
}

function runEdgeCaseTests(): void {
  const encoder = new TextEncoder();

  // 1. Cazuri limită PKCS#7 și CBC
  assertThrows(
    () => pkcs7Unpad(new Uint8Array(16).fill(0xff), 16),
    "pkcs7Unpad rejects corrupted padding byte",
  );

  assertThrows(
    () =>
      runBlockCipherCbc(
        new Uint8Array(16),
        new Uint8Array(16),
        new Uint8Array(8), // IV greșit pentru bloc de 16 octeți
        16,
        (b, k, m) => runAes128Block(b, k, m).finalOutput,
        "encrypt",
      ),
    "CBC rejects IV with wrong length",
  );

  assertThrows(
    () =>
      runBlockCipherCbc(
        new Uint8Array(10), // nu este multiplu de 8
        new Uint8Array(8),
        new Uint8Array(8),
        8,
        (b, k, m) => runDesBlock(b, k, m).finalOutput,
        "decrypt",
      ),
    "CBC decrypt rejects ciphertext not multiple of blockSize",
  );

  // 2. Mesaj gol la conversii
  const empty = new Uint8Array(0);
  assertTrue(
    bytesToHex(empty) === "" &&
      bytesToText(empty) === "" &&
      bytesToBinary(empty) === "",
    "Byte converters handle empty Uint8Array cleanly",
  );

  // 3. PKCS#7 pe mesaj gol produce un bloc complet de padding
  const paddedEmpty8 = pkcs7Pad(encoder.encode(""), 8);
  assertTrue(
    paddedEmpty8.length === 8 && paddedEmpty8.every((byte) => byte === 8),
    "pkcs7Pad on empty input produces 8 bytes of value 8",
  );

  console.log("\nTestele pentru cazuri limită au trecut!");
}

runEdgeCaseTests();
