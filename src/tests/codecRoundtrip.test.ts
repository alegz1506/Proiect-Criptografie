import {
  textToBytes,
  bytesToText,
  hexToBytes,
  bytesToHex,
} from "../core/utils/bitOperations";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runCodecRoundtripTests(): void {
  // 1. Text <-> Bytes (ASCII și diacritice)
  const sampleText = "Test integrare UI/API: ăâîșț 123!";
  const asBytes = textToBytes(sampleText);
  assertTrue(
    asBytes instanceof Uint8Array && asBytes.length > 0,
    "textToBytes produces non-empty Uint8Array",
  );
  assertTrue(
    bytesToText(asBytes) === sampleText,
    "bytesToText restores original UTF-8 text",
  );

  // 2. Hex <-> Bytes
  const sampleHex = "000a1f80ff";
  const parsedBytes = hexToBytes(sampleHex);
  assertTrue(
    parsedBytes.length === 5,
    "hexToBytes parses 10 hex chars into 5 bytes",
  );
  assertTrue(
    bytesToHex(parsedBytes) === sampleHex,
    "bytesToHex restores hex string",
  );

  console.log("\nTestele de conversie text/hex au trecut!");
}

runCodecRoundtripTests();
