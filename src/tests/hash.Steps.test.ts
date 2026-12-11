import { runSha256, runHmacSha256 } from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runHashStepsTests(): void {
  const encoder = new TextEncoder();

  // 1. Pașii intermediari și lungimea ieșirii pentru SHA-256
  const sha = runSha256(encoder.encode("verificare-pasi-sha256"));
  assertTrue(
    sha.finalOutput.length === 32,
    "runSha256 outputs a 32-byte digest",
  );
  assertTrue(sha.steps.length > 0, "runSha256 produces intermediate steps");
  assertTrue(
    sha.steps.every(
      (s) => s.title.trim().length > 0 && s.description.trim().length > 0,
    ),
    "Every SHA-256 step has non-empty title and description",
  );

  // 2. Pașii intermediari și lungimea ieșirii pentru HMAC-SHA256
  const hmac = runHmacSha256(
    encoder.encode("mesaj-hmac"),
    encoder.encode("cheie-hmac"),
  );
  assertTrue(
    hmac.finalOutput.length === 32,
    "runHmacSha256 outputs a 32-byte MAC",
  );
  assertTrue(
    hmac.steps.length > 0,
    "runHmacSha256 produces intermediate steps",
  );
  assertTrue(
    hmac.steps.every(
      (s) => s.title.trim().length > 0 && s.description.trim().length > 0,
    ),
    "Every HMAC-SHA256 step has non-empty title and description",
  );

  console.log("\nTestele pentru pașii SHA-256 și HMAC-SHA256 au trecut!");
}

runHashStepsTests();
