import {
  runSha256,
  runHmacSha256,
  verifyHmacSha256,
  bytesToHex,
} from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runHashingTests(): void {
  const encoder = new TextEncoder();

  // 1. SHA-256 pe mesaj multi-bloc (> 64 octeți)
  const multiBlockMsg = encoder.encode("A".repeat(130));
  const shaMulti = runSha256(multiBlockMsg);
  assertTrue(
    shaMulti.metadata?.blocksProcessed === 3,
    "SHA-256 processes 130-byte input across 3 512-bit blocks",
  );
  assertTrue(
    shaMulti.steps.length >= 4,
    "SHA-256 records steps per block and final digest",
  );

  // 2. HMAC-SHA256 cu cheie mai lungă de 64 de octeți (RFC 2104)
  const longKey = encoder.encode("K".repeat(120));
  const payload = encoder.encode("payload-integritate");
  const hmacLongKey = runHmacSha256(payload, longKey);

  assertTrue(
    verifyHmacSha256(payload, longKey, hmacLongKey.finalOutput),
    "HMAC-SHA256 verifies valid MAC with key > 64 bytes",
  );
  assertTrue(
    !verifyHmacSha256(payload, longKey, new Uint8Array(32).fill(0)),
    "HMAC-SHA256 rejects forged MAC of same length",
  );
  assertTrue(
    !verifyHmacSha256(payload, longKey, new Uint8Array(16).fill(1)),
    "HMAC-SHA256 rejects MAC with mismatched length",
  );
  assertTrue(
    bytesToHex(hmacLongKey.finalOutput).length === 64,
    "HMAC-SHA256 output is 256 bits (64 hex chars)",
  );

  console.log("\nTestele pentru hashing și HMAC au trecut!");
}

runHashingTests();
