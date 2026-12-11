import { runSha256, runHmacSha256, bytesToHex } from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runIntegrityTamperTests(): void {
  const encoder = new TextEncoder();

  // 1. SHA-256 detectează modificarea mesajului
  const h1 = bytesToHex(runSha256(encoder.encode("document-v1")).finalOutput);
  const h2 = bytesToHex(runSha256(encoder.encode("document-v2")).finalOutput);
  assertTrue(h1 !== h2, "SHA-256 changes digest when message changes");

  // 2. HMAC-SHA256 detectează modificarea mesajului sau a cheii
  const key = encoder.encode("cheie-integritate");
  const macOriginal = bytesToHex(
    runHmacSha256(encoder.encode("payload-ok"), key).finalOutput,
  );
  const macTamperedMsg = bytesToHex(
    runHmacSha256(encoder.encode("payload-mod"), key).finalOutput,
  );
  const macTamperedKey = bytesToHex(
    runHmacSha256(encoder.encode("payload-ok"), encoder.encode("alta-cheie"))
      .finalOutput,
  );

  assertTrue(
    macOriginal !== macTamperedMsg,
    "HMAC-SHA256 changes MAC when message is tampered",
  );
  assertTrue(
    macOriginal !== macTamperedKey,
    "HMAC-SHA256 changes MAC when key is changed",
  );

  console.log(
    "\nTestele pentru integritate și detecția modificărilor au trecut!",
  );
}

runIntegrityTamperTests();
