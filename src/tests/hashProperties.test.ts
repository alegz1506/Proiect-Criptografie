import { runSha256, runHmacSha256, bytesToHex } from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runHashPropertiesTests(): void {
  const encoder = new TextEncoder();
  const msg = encoder.encode("determinism-check-2026");

  const shaA = runSha256(msg);
  const shaB = runSha256(msg);
  assertTrue(
    bytesToHex(shaA.finalOutput) === bytesToHex(shaB.finalOutput) &&
      shaA.algorithm === "SHA-256" &&
      Array.isArray(shaA.steps),
    "SHA-256 is deterministic and returns standard AlgorithmResult",
  );

  const key1 = encoder.encode("cheia-unu");
  const key2 = encoder.encode("cheia-doi");
  const mac1A = runHmacSha256(msg, key1);
  const mac1B = runHmacSha256(msg, key1);
  const mac2 = runHmacSha256(msg, key2);

  assertTrue(
    bytesToHex(mac1A.finalOutput) === bytesToHex(mac1B.finalOutput),
    "HMAC-SHA256 is deterministic for identical message and key",
  );
  assertTrue(
    bytesToHex(mac1A.finalOutput) !== bytesToHex(mac2.finalOutput),
    "HMAC-SHA256 changes output when key changes",
  );

  console.log("\nTestele pentru proprietățile de hash și HMAC au trecut!");
}

runHashPropertiesTests();
