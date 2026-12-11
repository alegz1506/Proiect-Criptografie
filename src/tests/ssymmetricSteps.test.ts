import {
  generateRsaKeyPair,
  runRsaEncrypt,
  runRsaDecrypt,
  RFC3526_GROUP14_2048,
  runDiffieHellmanExchange,
  bytesToText,
} from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runAsymmetricStepsTests(): void {
  const encoder = new TextEncoder();

  // 1. RSA-1024 round-trip și pași intermediari
  const keys1024 = generateRsaKeyPair(1024);
  const shortMsg = "RSA-1024 OK";
  const enc = runRsaEncrypt(encoder.encode(shortMsg), keys1024.publicKey);
  const dec = runRsaDecrypt(enc.finalOutput, keys1024.privateKey);

  assertTrue(
    bytesToText(dec.finalOutput) === shortMsg,
    "RSA-1024 encrypt/decrypt preserves message",
  );
  assertTrue(
    enc.steps.length > 0 &&
      enc.steps.every(
        (s) => s.title.trim().length > 0 && s.description.trim().length > 0,
      ),
    "RSA encrypt produces valid intermediate steps",
  );
  assertTrue(
    dec.steps.length > 0 &&
      dec.steps.every(
        (s) => s.title.trim().length > 0 && s.description.trim().length > 0,
      ),
    "RSA decrypt produces valid intermediate steps",
  );

  // 2. Pașii intermediari pentru Diffie-Hellman
  const dh = runDiffieHellmanExchange(RFC3526_GROUP14_2048, 777n, 888n);
  assertTrue(
    dh.steps.length > 0 &&
      dh.steps.every(
        (s) => s.title.trim().length > 0 && s.description.trim().length > 0,
      ),
    "Diffie-Hellman produces valid intermediate steps",
  );

  console.log("\nTestele pentru pașii asimetrici și RSA-1024 au trecut!");
}

runAsymmetricStepsTests();
