import {
  generateRsaKeyPair,
  runRsaEncrypt,
  runRsaDecrypt,
  RFC3526_GROUP14_2048,
  runDiffieHellmanExchange,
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

function runAsymmetricTests(): void {
  const encoder = new TextEncoder();

  // 1. RSA round-trip și pași intermediari
  const keys = generateRsaKeyPair(256);
  const plainBytes = encoder.encode("ASYM-2026");
  const encRes = runRsaEncrypt(plainBytes, keys.publicKey);
  const decRes = runRsaDecrypt(encRes.finalOutput, keys.privateKey);

  assertTrue(
    encRes.steps.length >= 2,
    "RSA encrypt produces intermediate steps",
  );
  assertTrue(
    decRes.steps.length >= 2,
    "RSA decrypt produces intermediate steps",
  );
  assertTrue(
    bytesToText(decRes.finalOutput) === "ASYM-2026",
    "RSA decrypt recovers original text",
  );

  // 2. RSA aruncă eroare dacă m >= n
  const oversized = new Uint8Array(64).fill(0xff);
  assertThrows(
    () => runRsaEncrypt(oversized, keys.publicKey),
    "RSA encrypt rejects message >= modulus n",
  );

  // 3. Diffie-Hellman determinist pe chei private fixe
  const dh1 = runDiffieHellmanExchange(
    RFC3526_GROUP14_2048,
    123456789n,
    987654321n,
  );
  const dh2 = runDiffieHellmanExchange(
    RFC3526_GROUP14_2048,
    123456789n,
    987654321n,
  );
  assertTrue(dh1.steps.length === 4, "Diffie-Hellman records 4 exchange steps");
  assertTrue(
    bytesToHex(dh1.finalOutput) === bytesToHex(dh2.finalOutput),
    "Diffie-Hellman derives identical shared secret for same private keys",
  );

  console.log("\nTestele pentru criptografia asimetrică au trecut!");
}

runAsymmetricTests();
